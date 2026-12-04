import { NextRequest, NextResponse } from "next/server";
import { getAuthUser, isAdminEmail } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { escapeHtml, sendEmail } from "@/lib/email";
import { formatOrderCode } from "@/lib/ids";
import { formatNaira } from "@/lib/price";
import { isValidUuid } from "@/lib/validation";

const VALID_PAYMENT_STATUSES = new Set([
  "Pending",
  "Paid",
  "Paid_Oversold",
  "Failed",
  "Refunded",
]);
const VALID_DELIVERY_STATUSES = new Set([
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdminEmail(authUser.email)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }
    const body = await req.json();

    const updatePayload: Record<string, unknown> = {};
    if (typeof body.payment_status === "string") {
      if (!VALID_PAYMENT_STATUSES.has(body.payment_status)) {
        return NextResponse.json({ error: "Invalid payment_status" }, { status: 400 });
      }
      updatePayload.payment_status = body.payment_status;
    }
    if (typeof body.delivery_status === "string") {
      if (!VALID_DELIVERY_STATUSES.has(body.delivery_status)) {
        return NextResponse.json({ error: "Invalid delivery_status" }, { status: 400 });
      }
      updatePayload.delivery_status = body.delivery_status;
    }
    if (typeof body.tracking_number === "string") {
      updatePayload.tracking_number = body.tracking_number.trim() || null;
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    }

    const supabase = getSupabase();
    const { data: beforeOrder } = await supabase
      .from("orders")
      .select("tracking_number")
      .eq("order_id", id)
      .maybeSingle();

    const { data: rpcRows, error: rpcErr } = await supabase.rpc("admin_update_order", {
      p_order_id: id,
      p_payment_status:
        typeof updatePayload.payment_status === "string" ? updatePayload.payment_status : null,
      p_delivery_status:
        typeof updatePayload.delivery_status === "string" ? updatePayload.delivery_status : null,
      p_tracking_number:
        "tracking_number" in updatePayload
          ? (updatePayload.tracking_number as string | null)
          : null,
      p_update_tracking: "tracking_number" in updatePayload,
    });

    if (rpcErr || !Array.isArray(rpcRows) || !rpcRows[0]) {
      console.error("admin_update_order RPC error:", rpcErr);
      return NextResponse.json(
        { error: "Failed to update order atomically." },
        { status: 500 }
      );
    }

    const row = rpcRows[0] as {
      ok: boolean;
      status_code: number;
      reason: string;
      previous_payment_status: string | null;
      previous_delivery_status: string | null;
      updated_order: Record<string, unknown> | null;
    };

    if (!row.ok || !row.updated_order) {
      return NextResponse.json(
        { error: row.reason || "Unable to update order" },
        { status: row.status_code || 409 }
      );
    }

    const data = row.updated_order as {
      order_id: string;
      order_date: string;
      user_id?: string | null;
      customer_email?: string | null;
      customer_name?: string | null;
      total_amount: number | string;
      payment_status: string;
      delivery_status?: string | null;
      tracking_number?: string | null;
    };

    const code = formatOrderCode(data.order_id, data.order_date);

    if (
      updatePayload.payment_status === "Refunded" &&
      row.previous_payment_status !== "Refunded"
    ) {
      if (data.user_id) {
        await supabase.from("notifications").insert([
          {
            user_id: data.user_id,
            email: data.customer_email ?? null,
            title: "Order Refunded",
            message: `Your order ${code} has been marked as refunded.`,
            link: `/orders/${data.order_id}`,
          },
        ]);
      }

      if (data.customer_email) {
        await sendEmail({
          to: data.customer_email,
          subject: `PR3SSCTRL Refund Processed (${code})`,
          html: `<p>Hi ${escapeHtml(data.customer_name || "there")},</p>
            <p>Your order <strong>${escapeHtml(code)}</strong> (${formatNaira(
              data.total_amount
            )}) has been marked as <strong>Refunded</strong>.</p>
            <p>Depending on your bank, funds may take 3–7 business days to reflect.</p>
            <p>— PR3SSCTRL</p>`,
        });
      }
    }

    const deliveryStatusChanged =
      typeof updatePayload.delivery_status === "string" &&
      updatePayload.delivery_status !== row.previous_delivery_status;
    const trackingChanged =
      "tracking_number" in updatePayload &&
      (data.tracking_number ?? null) !== (beforeOrder?.tracking_number ?? null);

    if (data.customer_email && (deliveryStatusChanged || trackingChanged)) {
      await sendEmail({
        to: data.customer_email,
        subject: `PR3SSCTRL Order Update (${code})`,
        html: `<p>Hi ${escapeHtml(data.customer_name || "there")},</p>
          <p>Your order <strong>${escapeHtml(code)}</strong> status is now: <strong>${escapeHtml(data.delivery_status || "Updated")}</strong>.</p>
          ${data.tracking_number ? `<p>Tracking Number: <strong>${escapeHtml(data.tracking_number)}</strong></p>` : ""}
          <p>— PR3SSCTRL</p>`,
      });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("PATCH admin order error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
