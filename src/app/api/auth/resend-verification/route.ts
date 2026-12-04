import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, hashOneTimeToken } from "@/lib/auth";
import { escapeHtml, getSiteUrl, sendEmail } from "@/lib/email";
import { checkDistributedRateLimit } from "@/lib/rateLimit";
import { getSupabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = await checkDistributedRateLimit(`auth:resend-verify:${authUser.userId}`, 3, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Please wait a minute before requesting another verification email." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const supabase = getSupabase();
    const { data: user, error } = await supabase
      .from("users")
      .select("id, username, email, email_verified")
      .eq("id", authUser.userId)
      .maybeSingle();

    if (error || !user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (user.email_verified) {
      return NextResponse.json({ message: "Your email is already verified." });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationTokenHash = hashOneTimeToken(verificationToken);
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const payload: Record<string, unknown> = {
      verification_token: verificationTokenHash,
      verification_token_expires: verificationExpires,
    };

    let { error: updateError } = await supabase
      .from("users")
      .update(payload)
      .eq("id", user.id);

    if (updateError?.message?.includes("verification_token_expires")) {
      const retry = await supabase
        .from("users")
        .update({ verification_token: verificationTokenHash })
        .eq("id", user.id);
      updateError = retry.error;
    }

    if (updateError) {
      return NextResponse.json({ error: "Failed to generate verification link." }, { status: 500 });
    }

    const verifyUrl = `${getSiteUrl()}/api/auth/verify-email?token=${encodeURIComponent(
      verificationToken
    )}`;

    await sendEmail({
      to: user.email,
      subject: "Verify your PR3SSCTRL email",
      html: `<p>Hi ${escapeHtml(user.username || "there")},</p>
        <p>Click below to verify your email address (expires in 24 hours):</p>
        <p><a href="${verifyUrl}">Verify Email Address</a></p>
        <p>— PR3SSCTRL</p>`,
    });

    return NextResponse.json({ message: "Verification email sent. Please check your inbox." });
  } catch (err) {
    console.error("Resend verification error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
