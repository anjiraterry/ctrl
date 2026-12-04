import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, verifyGuestOrderToken } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { isValidUuid } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: orderId } = await context.params;
    if (!isValidUuid(orderId)) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }
    const authUser = await getAuthUser(req);
    const body = await req.json().catch(() => ({}));
    const guestToken = typeof body.guestToken === "string" ? body.guestToken.trim() : "";

    const supabase = getSupabase();
    const { data: order, error } = await supabase
      .from("orders")
      .select(
        "order_id, user_id, total_amount, payment_status, delivery_status, customer_name, customer_email, customer_phone"
      )
      .eq("order_id", orderId)
      .maybeSingle();

    if (error || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const isOwner = Boolean(authUser && order.user_id && order.user_id === authUser.userId);
    const isGuestOwner = !order.user_id && verifyGuestOrderToken(orderId, guestToken);
    let isVerifiedEmailOwner = false;
    if (
      !order.user_id &&
      authUser &&
      order.customer_email &&
      order.customer_email.trim().toLowerCase() === authUser.email.trim().toLowerCase()
    ) {
      const { data: u } = await supabase
        .from("users")
        .select("email_verified")
        .eq("id", authUser.userId)
        .maybeSingle();
      isVerifiedEmailOwner = Boolean(u?.email_verified);
    }

    if (!isOwner && !isGuestOwner && !isVerifiedEmailOwner) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (order.delivery_status === "Cancelled") {
      return NextResponse.json(
        { error: "Cancelled orders cannot be paid." },
        { status: 409 }
      );
    }

    if (order.payment_status !== "Pending") {
      return NextResponse.json(
        { error: "This order does not have a pending payment." },
        { status: 409 }
      );
    }

    const txRef = `${orderId}_${Date.now()}`;
    await supabase
      .from("orders")
      .update({ tx_ref: txRef })
      .eq("order_id", orderId)
      .eq("payment_status", "Pending");

    return NextResponse.json({
      orderId,
      txRef,
      totalAmount: Number(order.total_amount),
      customer: {
        name: order.customer_name || "Customer",
        email: order.customer_email || "",
        phone_number: order.customer_phone || "",
      },
    });
  } catch (err) {
    console.error("POST /api/orders/[id]/retry-payment error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
