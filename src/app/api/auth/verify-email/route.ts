import { NextRequest, NextResponse } from "next/server";
import { hashOneTimeToken } from "@/lib/auth";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rateLimit";
import { getSupabase } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkDistributedRateLimit(`auth:verify:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.redirect(new URL("/orders?verified=error", req.url));
  }

  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token")?.trim();

  if (!token) {
    return NextResponse.redirect(new URL("/orders?verified=invalid", req.url));
  }

  try {
    const supabase = getSupabase();
    const tokenHash = hashOneTimeToken(token);
    let { data: user, error } = await supabase
      .from("users")
      .select("id, email, verification_token_expires")
      .eq("verification_token", tokenHash)
      .maybeSingle();

    if (error?.message?.includes("verification_token_expires")) {
      const retry = await supabase
        .from("users")
        .select("id, email")
        .eq("verification_token", tokenHash)
        .maybeSingle();
      user = retry.data as typeof user;
      error = retry.error;
    }

    if (error || !user) {
      return NextResponse.redirect(new URL("/orders?verified=invalid", req.url));
    }

    if (
      user.verification_token_expires &&
      new Date(user.verification_token_expires) < new Date()
    ) {
      return NextResponse.redirect(new URL("/orders?verified=expired", req.url));
    }

    const updatePayload: Record<string, unknown> = {
      email_verified: true,
      verification_token: null,
      verification_token_expires: null,
    };
    const { error: updateErr } = await supabase
      .from("users")
      .update(updatePayload)
      .eq("id", user.id);

    if (updateErr?.message?.includes("verification_token_expires")) {
      await supabase
        .from("users")
        .update({ email_verified: true, verification_token: null })
        .eq("id", user.id);
    }

    // Backfill past guest orders matching this newly verified email
    if (user.email) {
      await supabase
        .from("orders")
        .update({ user_id: user.id })
        .is("user_id", null)
        .eq("customer_email", user.email.trim().toLowerCase());
    }

    return NextResponse.redirect(new URL("/orders?verified=1", req.url));
  } catch {
    return NextResponse.redirect(new URL("/orders?verified=error", req.url));
  }
}
