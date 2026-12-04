import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { hashOneTimeToken } from "@/lib/auth";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rateLimit";
import { getSupabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkDistributedRateLimit(`auth:reset:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const token = typeof body.token === "string" ? body.token.trim() : "";
    const newPassword = typeof body.password === "string" ? body.password : "";

    if (!token || newPassword.length < 6 || newPassword.length > 128) {
      return NextResponse.json(
        { error: "Valid reset token and new password (6–128 chars) are required." },
        { status: 400 }
      );
    }

    const supabase = getSupabase();
    const tokenHash = hashOneTimeToken(token);
    const { data: user, error } = await supabase
      .from("users")
      .select("id, reset_token_expires, token_version")
      .eq("reset_token", tokenHash)
      .maybeSingle();

    if (error || !user) {
      return NextResponse.json({ error: "Invalid or expired reset token." }, { status: 400 });
    }

    if (!user.reset_token_expires || new Date(user.reset_token_expires) < new Date()) {
      return NextResponse.json({ error: "Reset token has expired." }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const nextTokenVersion =
      typeof (user as { token_version?: unknown }).token_version === "number"
        ? ((user as { token_version: number }).token_version + 1)
        : 1;
    let { error: updateError } = await supabase
      .from("users")
      .update({
        password_hash: passwordHash,
        reset_token: null,
        reset_token_expires: null,
        token_version: nextTokenVersion,
      })
      .eq("id", user.id);

    if (updateError?.message?.includes("token_version")) {
      const retry = await supabase
        .from("users")
        .update({
          password_hash: passwordHash,
          reset_token: null,
          reset_token_expires: null,
        })
        .eq("id", user.id);
      updateError = retry.error;
    }

    if (updateError) {
      return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });
    }

    return NextResponse.json({ message: "Password updated successfully. You can now log in." });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
