import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { hashOneTimeToken } from "@/lib/auth";
import { escapeHtml, getSiteUrl, sendEmail } from "@/lib/email";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rateLimit";
import { getSupabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkDistributedRateLimit(`auth:forgot:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many password reset requests. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data: user } = await supabase
      .from("users")
      .select("id, username, email")
      .eq("email", email)
      .maybeSingle();

    if (user) {
      const resetToken = crypto.randomBytes(32).toString("hex");
      const resetTokenHash = hashOneTimeToken(resetToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

      await supabase
        .from("users")
        .update({
          reset_token: resetTokenHash,
          reset_token_expires: expiresAt,
        })
        .eq("id", user.id);

      const resetUrl = `${getSiteUrl()}/reset-password?token=${encodeURIComponent(resetToken)}`;
      await sendEmail({
        to: user.email,
        subject: "Reset your PR3SSCTRL password",
        html: `<p>Hi ${escapeHtml(user.username || "there")},</p>
          <p>Click the link below to reset your password. This link expires in 1 hour.</p>
          <p><a href="${resetUrl}">Reset Password</a></p>
          <p>If you did not request this, you can safely ignore this email.</p>
          <p>— PR3SSCTRL</p>`,
      });
    }

    // Always return 200 to avoid email enumeration
    return NextResponse.json({
      message: "If an account exists for that email, a password reset link has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
