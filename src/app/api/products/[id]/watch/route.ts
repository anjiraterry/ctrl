import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rateLimit";
import { getSupabase } from "@/lib/supabase";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ip = getClientIp(req);
  const rl = await checkDistributedRateLimit(`watch:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const { id: productId } = await context.params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId)) {
      return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
    }
    const authUser = await getAuthUser(req);
    const body = await req.json().catch(() => ({}));
    const email =
      typeof body.email === "string" && body.email.trim()
        ? body.email.trim().toLowerCase()
        : authUser?.email?.toLowerCase() || "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }

    const supabase = getSupabase();
    const { error } = await supabase
      .from("restock_watches")
      .upsert(
        {
          product_id: productId,
          user_id: authUser?.userId ?? null,
          email,
          notified: false,
        },
        { onConflict: "product_id,email" }
      );

    if (error) {
      return NextResponse.json({ error: "Failed to save restock watch" }, { status: 500 });
    }

    return NextResponse.json({ message: "You will be notified when this item is restocked." });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
