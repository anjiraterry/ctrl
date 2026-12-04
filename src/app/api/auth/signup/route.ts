import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  hashOneTimeToken,
  isAdminEmail,
  signAuthToken,
  USER_PUBLIC_COLUMNS,
} from "@/lib/auth";
import { escapeHtml, getSiteUrl, sendEmail } from "@/lib/email";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rateLimit";
import { getSupabase } from "@/lib/supabase";
import { isValidEmail, isValidPhone, normalizePhone } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkDistributedRateLimit(`auth:signup:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = normalizePhone(body.phone);
    const password = typeof body.password === "string" ? body.password : "";

    if (!username || !email || !isValidEmail(email) || password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: "Valid username, email, and password (6–128 chars) are required." },
        { status: 400 }
      );
    }

    if (phone && !isValidPhone(phone)) {
      return NextResponse.json(
        { error: "Please enter a valid phone number (7–20 digits)." },
        { status: 400 }
      );
    }

    const supabase = getSupabase();

    const { data: existing, error: checkError } = await supabase
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (checkError) {
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }

    if (existing) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 409 }
      );
    }

    if (phone) {
      const { data: existingPhone, error: phoneCheckError } = await supabase
        .from("users")
        .select("id")
        .eq("phone_number", phone)
        .maybeSingle();

      if (phoneCheckError) {
        return NextResponse.json({ error: "Database error" }, { status: 500 });
      }

      if (existingPhone) {
        return NextResponse.json(
          { error: "An account with this phone number already exists" },
          { status: 409 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationTokenHash = hashOneTimeToken(verificationToken);
    const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const userInsertPayload: Record<string, unknown> = {
      username,
      email,
      phone_number: phone,
      password_hash: passwordHash,
      email_verified: false,
      verification_token: verificationTokenHash,
      verification_token_expires: verificationExpires,
    };

    let { data: createdUser, error: insertError } = await supabase
      .from("users")
      .insert([userInsertPayload])
      .select(USER_PUBLIC_COLUMNS)
      .single();

    if (insertError?.message?.includes("verification_token_expires")) {
      delete userInsertPayload.verification_token_expires;
      const retry = await supabase
        .from("users")
        .insert([userInsertPayload])
        .select(USER_PUBLIC_COLUMNS)
        .single();
      createdUser = retry.data;
      insertError = retry.error;
    }

    if (insertError || !createdUser) {
      if (insertError?.code === "23505") {
        return NextResponse.json(
          { error: "An account with this email or phone number already exists" },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: "Failed to create user" }, { status: 500 });
    }

    const verifyUrl = `${getSiteUrl()}/api/auth/verify-email?token=${encodeURIComponent(
      verificationToken
    )}`;
    await sendEmail({
      to: createdUser.email,
      subject: "Verify your PR3SSCTRL email",
      html: `<p>Hi ${escapeHtml(createdUser.username)},</p>
        <p>Welcome to PR3SSCTRL! Please verify your email address to link any past guest orders and receive updates:</p>
        <p><a href="${verifyUrl}">Verify Email Address</a></p>
        <p>— PR3SSCTRL</p>`,
    });

    const token = signAuthToken({
      userId: createdUser.id,
      email: createdUser.email,
      tokenVersion: 0,
    });
    const response = NextResponse.json(
      {
        message: "User created",
        user: { ...createdUser, isAdmin: isAdminEmail(createdUser.email) },
      },
      { status: 201 }
    );

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
    });

    return response;
  } catch (error) {
    console.error("Signup error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
