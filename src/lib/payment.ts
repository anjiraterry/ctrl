import { escapeHtml, getSiteUrl, sendEmail } from "@/lib/email";
import { signGuestOrderToken, verifyGuestOrderToken } from "@/lib/auth";
import { verifyFlutterwaveTransaction } from "@/lib/flutterwave";
import { formatOrderCode } from "@/lib/ids";
import { formatNaira } from "@/lib/price";
import { getSupabase } from "@/lib/supabase";

export interface SettleResult {
  ok: boolean;
  status: number;
  message: string;
  orderId?: string;
  alreadyPaid?: boolean;
}

async function notifyAdminsRefundRequired(params: {
  orderId: string;
  orderDate?: string | null;
  totalAmount: number | string;
  customerEmail?: string | null;
  txIdStr: string;
  reason: string;
}) {
  const adminEmails = (process.env.ADMIN_EMAILS || process.env.EMAIL_FROM || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const code = formatOrderCode(params.orderId, params.orderDate ?? undefined);
  await Promise.allSettled(
    adminEmails.map((to) =>
      sendEmail({
        to,
        subject: `URGENT: Paid Order Requires Refund (${code})`,
        html: `<p>Order <strong>${escapeHtml(code)}</strong> (${escapeHtml(
          params.orderId
        )}) was paid on Flutterwave (Ref: <strong>${escapeHtml(
          params.txIdStr
        )}</strong>, Amount: <strong>${formatNaira(
          params.totalAmount
        )}</strong>) but could not settle: <em>${escapeHtml(params.reason)}</em>.</p>
        <p>Please issue a refund or contact ${escapeHtml(
          params.customerEmail || "the customer"
        )} immediately.</p>`,
      })
    )
  );
}

/**
 * Verifies a Flutterwave transaction against an order and idempotently settles it.
 * Enforces tx_ref binding to orderId and prevents transactionId replay across orders.
 */
export async function verifyAndSettleOrderPayment(params: {
  transactionId: string | number;
  orderId: string;
  expectedUserId?: string | null;
  guestToken?: string | null;
  enforceUserOwnership?: boolean;
}): Promise<SettleResult> {
  const {
    transactionId,
    orderId,
    expectedUserId,
    guestToken,
    enforceUserOwnership = false,
  } = params;
  const txIdStr = String(transactionId).trim();

  if (!txIdStr || !orderId) {
    return { ok: false, status: 400, message: "transactionId and orderId are required." };
  }

  const supabase = getSupabase();
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select(
      "order_id, user_id, total_amount, payment_status, delivery_status, customer_email, customer_name, order_date, coupon_code, tx_ref, payment_reference"
    )
    .eq("order_id", orderId)
    .maybeSingle();

  if (orderError || !order) {
    return { ok: false, status: 404, message: "Order not found" };
  }

  if (enforceUserOwnership) {
    if (order.user_id) {
      if (order.user_id !== expectedUserId) {
        return { ok: false, status: 401, message: "Unauthorized" };
      }
    } else if (!verifyGuestOrderToken(orderId, guestToken || "")) {
      let isVerifiedEmailOwner = false;
      if (expectedUserId && order.customer_email) {
        const { data: u } = await supabase
          .from("users")
          .select("email, email_verified")
          .eq("id", expectedUserId)
          .maybeSingle();
        isVerifiedEmailOwner = Boolean(
          u?.email_verified &&
            u.email?.trim().toLowerCase() === order.customer_email.trim().toLowerCase()
        );
      }
      if (!isVerifiedEmailOwner) {
        return { ok: false, status: 401, message: "Unauthorized" };
      }
    }
  }

  // Prevent replay: ensure this Flutterwave transaction ID hasn't already settled a DIFFERENT order
  const { data: existingTxOrder } = await supabase
    .from("orders")
    .select("order_id")
    .eq("payment_reference", txIdStr)
    .maybeSingle();

  if (existingTxOrder && existingTxOrder.order_id !== orderId) {
    return {
      ok: false,
      status: 409,
      message: "Transaction ID has already been used for another order.",
    };
  }

  const verification = await verifyFlutterwaveTransaction(txIdStr);
  const txData = verification.data;

  // Bind Flutterwave tx_ref to this specific order
  const txRefMatchesOrder =
    typeof txData?.tx_ref === "string" &&
    (txData.tx_ref === order.tx_ref || txData.tx_ref.startsWith(`${orderId}_`) || txData.tx_ref === orderId);

  const isSuccessful =
    verification.status === "success" &&
    txData?.status === "successful" &&
    txData?.currency === "NGN" &&
    txRefMatchesOrder &&
    Number(txData?.amount ?? 0) >= Number(order.total_amount);

  if (!isSuccessful) {
    return {
      ok: false,
      status: 400,
      message: "Payment verification failed, tx_ref mismatch, or amount mismatch.",
    };
  }

  if (order.payment_status === "Refunded") {
    return {
      ok: false,
      status: 409,
      message: "This order has already been refunded and cannot be re-settled.",
    };
  }

  if (order.payment_status === "Paid_Oversold") {
    return {
      ok: false,
      status: 409,
      message:
        "This order is already flagged for refund due to stock/cancellation conflict.",
    };
  }

  if (order.delivery_status === "Cancelled") {
    if (order.payment_status !== "Paid_Oversold" && order.payment_status !== "Refunded") {
      await supabase
        .from("orders")
        .update({
          payment_status: "Paid_Oversold",
          payment_reference: txIdStr,
          tx_ref: txData?.tx_ref ?? order.tx_ref ?? null,
        })
        .eq("order_id", orderId);

      await notifyAdminsRefundRequired({
        orderId,
        orderDate: order.order_date,
        totalAmount: order.total_amount,
        customerEmail: order.customer_email,
        txIdStr,
        reason: "Customer completed payment after order was cancelled",
      });
    }
    return {
      ok: false,
      status: 409,
      message:
        "Payment was received for a cancelled order. Our team has been alerted to issue a prompt refund.",
    };
  }

  if (order.payment_status === "Paid") {
    return {
      ok: true,
      status: 200,
      message: "Order already paid",
      orderId,
      alreadyPaid: true,
    };
  }

  const { data: rpcResult, error: rpcError } = await supabase.rpc("settle_order_payment", {
    p_order_id: orderId,
    p_payment_reference: txIdStr,
    p_tx_ref: txData?.tx_ref ?? null,
  });

  if (rpcError || !Array.isArray(rpcResult) || !rpcResult[0]) {
    console.error("settle_order_payment RPC error:", rpcError);
    return {
      ok: false,
      status: 500,
      message: "Payment settlement failed. Please retry shortly.",
    };
  }

  const row = rpcResult[0] as { settled: boolean; already_paid: boolean; reason: string };
  if (row.already_paid) {
    return { ok: true, status: 200, message: "Order already paid", orderId, alreadyPaid: true };
  }

  if (!row.settled) {
    const reason = row.reason || "Unable to settle order";
    const requiresRefund =
      reason.toLowerCase().includes("insufficient stock") ||
      reason.toLowerCase().includes("coupon");

    if (requiresRefund) {
      await supabase
        .from("orders")
        .update({
          payment_status: "Paid_Oversold",
          payment_reference: txIdStr,
          tx_ref: txData?.tx_ref ?? order.tx_ref ?? null,
        })
        .eq("order_id", orderId);

      await notifyAdminsRefundRequired({
        orderId,
        orderDate: order.order_date,
        totalAmount: order.total_amount,
        customerEmail: order.customer_email,
        txIdStr,
        reason,
      });

      return {
        ok: false,
        status: 409,
        message:
          "Payment was received, but the order could not be fulfilled. Our team has been alerted to issue a prompt refund.",
      };
    }
    return { ok: false, status: 409, message: reason };
  }

  const settled = true;

  if (settled) {
    const code = formatOrderCode(orderId, order.order_date);

    // Only authenticated users receive in-app notifications; guests receive email with signed link
    if (order.user_id) {
      await supabase.from("notifications").insert([
        {
          user_id: order.user_id,
          email: order.customer_email ?? null,
          title: "Order Confirmed — Receipt Ready",
          message: `Your payment for order ${code} was verified.`,
          link: `/orders/${orderId}`,
        },
      ]);
    }

    if (order.customer_email) {
      const orderUrl = order.user_id
        ? `${getSiteUrl()}/orders/${encodeURIComponent(orderId)}`
        : `${getSiteUrl()}/orders/${encodeURIComponent(orderId)}?token=${encodeURIComponent(
            signGuestOrderToken(orderId)
          )}`;
      await sendEmail({
        to: order.customer_email,
        subject: `PR3SSCTRL Order Confirmed (${code})`,
        html: `<p>Hi ${escapeHtml(order.customer_name || "there")},</p>
          <p>Your payment of <strong>${formatNaira(order.total_amount)}</strong> for order <strong>${escapeHtml(code)}</strong> has been verified.</p>
          <p><a href="${orderUrl}">Track Order &amp; View Receipt</a></p>
          <p>— PR3SSCTRL</p>`,
      });
    }
  }

  return {
    ok: true,
    status: 200,
    message: "Payment verified and order updated",
    orderId,
    alreadyPaid: !settled,
  };
}
