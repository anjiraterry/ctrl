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
      .select("order_id, user_id, customer_email, payment_status, delivery_status")
      .eq("order_id", orderId)
      .maybeSingle();

    if (error || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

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

    const isOwner = Boolean(authUser && order.user_id && order.user_id === authUser.userId);
    const isGuestOwner = !order.user_id && verifyGuestOrderToken(orderId, guestToken);

    if (!isOwner && !isGuestOwner && !isVerifiedEmailOwner) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (order.payment_status !== "Pending") {
      return NextResponse.json(
        { error: "Only unpaid pending orders can be cancelled here. Please contact support." },
        { status: 409 }
      );
    }

    if (order.delivery_status === "Cancelled") {
      return NextResponse.json({ message: "Order is already cancelled.", order });
    }

    if (order.delivery_status && order.delivery_status !== "Pending") {
      return NextResponse.json(
        { error: "Order is already being processed and cannot be cancelled." },
        { status: 409 }
      );
    }

    const { data: updated, error: updateError } = await supabase
      .from("orders")
      .update({ delivery_status: "Cancelled" })
      .eq("order_id", orderId)
      .eq("payment_status", "Pending")
      .select("order_id, payment_status, delivery_status")
      .single();

    if (updateError || !updated) {
      return NextResponse.json({ error: "Failed to cancel order" }, { status: 500 });
    }

    return NextResponse.json({ message: "Order cancelled.", order: updated });
  } catch (err) {
    console.error("POST /api/orders/[id]/cancel error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
