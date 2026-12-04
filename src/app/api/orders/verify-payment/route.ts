import { NextRequest, NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { verifyAndSettleOrderPayment } from "@/lib/payment";
import { checkDistributedRateLimit, getClientIp } from "@/lib/rateLimit";
import { getSupabase } from "@/lib/supabase";
import { isValidUuid } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkDistributedRateLimit(`orders:verify:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many payment verification attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const authUser = await getAuthUser(req);

  try {
    const body = await req.json();
    const { transactionId, orderId, clearCart, guestToken } = body;

    if (!transactionId || !orderId || !isValidUuid(String(orderId))) {
      return NextResponse.json(
        { error: "Valid transactionId and orderId are required." },
        { status: 400 }
      );
    }

    const result = await verifyAndSettleOrderPayment({
      transactionId,
      orderId: String(orderId),
      expectedUserId: authUser?.userId ?? null,
      guestToken: typeof guestToken === "string" ? guestToken.trim() : null,
      enforceUserOwnership: true,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.message }, { status: result.status });
    }

    if (clearCart && authUser) {
      const supabase = getSupabase();
      await supabase.from("cart").delete().eq("user_id", authUser.userId);
    }

    return NextResponse.json({
      message: result.message,
      orderId: result.orderId,
      paymentStatus: "Paid",
    });
  } catch (error) {
    console.error("Verify payment error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
