"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import PageShell from "@/components/layout/PageShell";
import RetroLoader from "@/components/ui/RetroLoader";
import StatusBadge from "@/components/ui/StatusBadge";
import { useOrders } from "@/hooks/useOrders";
import { useStore } from "@/context/StoreContext";
import { orderService } from "@/services/orderService";
import { formatNaira, parsePrice } from "@/lib/price";
import { formatOrderCode, generateProductCode } from "@/lib/ids";
import {
  FlutterwavePaymentResponse,
  loadFlutterwaveScript,
} from "@/lib/flutterwave-client";

const TRACKING_STEPS = ["Pending", "Processing", "Shipped", "Delivered"] as const;

export default function OrderDetailPage() {
  const params = useParams<{ id?: string }>();
  const orderId = params?.id ? decodeURIComponent(params.id) : "";
  const { authLoading, showToast } = useStore();
  const { orders, fetching, refresh } = useOrders();
  const [cancelling, setCancelling] = useState(false);
  const [cancelledLocally, setCancelledLocally] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paidLocally, setPaidLocally] = useState(false);

  const order = orders.find((o) => String(o.order_id) === orderId);

  const getGuestTokenForOrder = () => {
    if (typeof window !== "undefined") {
      const urlToken = new URLSearchParams(window.location.search).get("token")?.trim();
      if (urlToken) return urlToken;
    }
    try {
      const raw = localStorage.getItem("pr3ssctrl_guest_orders");
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        return parsed.find(
          (e: { orderId?: string; token?: string }) => e?.orderId === order?.order_id
        )?.token as string | undefined;
      }
    } catch {
      return undefined;
    }
    return undefined;
  };

  const handleCompletePayment = async () => {
    if (!order) return;
    setPaying(true);
    try {
      const guestToken = getGuestTokenForOrder();
      const retryData = await orderService.retryPayment(order.order_id, guestToken);
      await loadFlutterwaveScript();
      const publicKey = process.env.NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY;
      if (!publicKey || !window.FlutterwaveCheckout) {
        showToast("Flutterwave checkout is not configured", "error");
        setPaying(false);
        return;
      }
      window.FlutterwaveCheckout({
        public_key: publicKey,
        tx_ref: retryData.txRef,
        amount: retryData.totalAmount,
        currency: "NGN",
        payment_options: "card,mobilemoney,ussd,banktransfer",
        customer: retryData.customer,
        customizations: {
          title: "PR3SSCTRL Order Payment",
          description: `Complete payment for order ${formatOrderCode(order.order_id, order.order_date)}`,
        },
        callback: async (response: FlutterwavePaymentResponse) => {
          if (response.status === "successful" || response.status === "completed") {
            try {
              await orderService.verifyPayment({
                transactionId: response.transaction_id,
                orderId: order.order_id,
                clearCart: false,
                ...(guestToken ? { guestToken } : {}),
              });
              setPaidLocally(true);
              await refresh();
              showToast("Payment verified! Your order is confirmed.");
            } catch (err) {
              showToast(
                err instanceof Error ? err.message : "Payment verification failed",
                "error"
              );
            }
          } else {
            showToast("Payment was not completed", "error");
          }
          setPaying(false);
        },
        onclose: () => {
          setPaying(false);
        },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not start payment", "error");
      setPaying(false);
    }
  };

  if (authLoading || fetching) {
    return (
      <PageShell title="Order Details">
        <RetroLoader label="LOADING_ORDER" />
      </PageShell>
    );
  }

  if (!order) {
    return (
      <PageShell title="Order Not Found">
        <div className="text-center py-12 space-y-4">
          <p className="text-sm text-neutral-600">
            We couldn&apos;t find order #{orderId}.
          </p>
          <Link
            href="/orders"
            className="inline-block px-5 py-2.5 bg-black text-white text-sm font-semibold"
          >
            BACK TO ORDERS
          </Link>
        </div>
      </PageShell>
    );
  }

  const currentStepIndex = Math.max(
    0,
    TRACKING_STEPS.findIndex(
      (s) => s.toLowerCase() === (order.delivery_status || "Pending").toLowerCase()
    )
  );

  return (
    <PageShell
      title={`Order ${formatOrderCode(
        order.order_id,
        order.order_date,
        order.order_items?.[0]?.product?.category?.name || "MIX"
      )}`}
      narrow
    >
      <div className="flex items-center justify-between mb-6 text-sm">
        <Link href="/orders" className="text-[#0066FF] hover:underline">
          ← Back to Orders
        </Link>
        <div className="flex items-center gap-2">
          <StatusBadge status={paidLocally ? "Paid" : order.payment_status || "Pending"} />
          <StatusBadge status={cancelledLocally ? "Cancelled" : order.delivery_status || "Pending"} />
          {!cancelledLocally &&
            !paidLocally &&
            order.payment_status === "Pending" &&
            (order.delivery_status || "Pending") === "Pending" && (
              <>
                <button
                  type="button"
                  disabled={paying}
                  onClick={handleCompletePayment}
                  className="px-2.5 py-1 bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-mono uppercase cursor-pointer disabled:opacity-50"
                >
                  {paying ? "Opening..." : "Complete Payment"}
                </button>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={async () => {
                    setCancelling(true);
                    try {
                      await orderService.cancelOrder(order.order_id, getGuestTokenForOrder());
                      setCancelledLocally(true);
                      await refresh();
                      showToast("Order cancelled.");
                    } catch (err) {
                      showToast(
                        err instanceof Error ? err.message : "Could not cancel order",
                        "error"
                      );
                    } finally {
                      setCancelling(false);
                    }
                  }}
                  className="px-2.5 py-1 border border-red-300 text-red-700 hover:bg-red-50 text-xs font-mono uppercase cursor-pointer disabled:opacity-50"
                >
                  {cancelling ? "Cancelling..." : "Cancel Order"}
                </button>
              </>
            )}
        </div>
      </div>

      <div className="border border-neutral-200 bg-white p-6 space-y-8">
        {cancelledLocally || order.delivery_status === "Cancelled" ? (
          <div className="border border-red-200 bg-red-50 p-4 text-xs font-mono text-red-700 uppercase">
            This order has been cancelled.
          </div>
        ) : (
          <div>
            <h2 className="font-retro text-xs tracking-[2px] uppercase text-neutral-500 mb-4">
              Tracking Progress
            </h2>
            <div className="grid grid-cols-4 gap-2">
              {TRACKING_STEPS.map((step, idx) => {
                const reached = idx <= currentStepIndex;
                return (
                  <div key={step} className="space-y-2">
                    <div
                      className={`h-1.5 w-full ${
                        reached ? "bg-[#0066FF]" : "bg-neutral-200"
                      }`}
                    />
                    <p
                      className={`text-[11px] font-mono uppercase ${
                        reached ? "text-black font-semibold" : "text-neutral-400"
                      }`}
                    >
                      {step}
                    </p>
                  </div>
                );
              })}
            </div>
            {order.tracking_number && (
              <p className="text-xs font-mono text-neutral-600 mt-4">
                Tracking #: <span className="text-black font-semibold">{order.tracking_number}</span>
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-neutral-200 pt-6 text-sm">
          <div>
            <h3 className="font-retro text-xs tracking-[2px] uppercase text-neutral-500 mb-2">
              Delivery Details
            </h3>
            <p className="font-medium text-black">{order.customer_name || "Customer"}</p>
            {order.customer_phone && <p className="text-neutral-600">{order.customer_phone}</p>}
            {order.delivery_address && (
              <p className="text-neutral-600 mt-1">
                {order.delivery_address}
                {order.delivery_city ? `, ${order.delivery_city}` : ""}
                {order.delivery_state ? `, ${order.delivery_state}` : ""}
              </p>
            )}
          </div>
          <div className="sm:text-right">
            <h3 className="font-retro text-xs tracking-[2px] uppercase text-neutral-500 mb-2">
              Summary
            </h3>
            <p className="text-neutral-600">
              Date: {new Date(order.order_date).toLocaleDateString()}
            </p>
            <p className="text-lg font-bold text-black mt-1">
              Total: {formatNaira(order.total_amount)}
            </p>
          </div>
        </div>

        {order.order_items && order.order_items.length > 0 && (
          <div className="border-t border-neutral-200 pt-6">
            <h3 className="font-retro text-xs tracking-[2px] uppercase text-neutral-500 mb-3">
              Items
            </h3>
            <div className="divide-y divide-neutral-100">
              {order.order_items.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div className="flex items-center gap-3">
                    {item.product?.img && (
                      <img
                        src={item.product.img}
                        alt={item.product?.title || "Product"}
                        className="w-12 h-12 object-cover border border-neutral-200 bg-neutral-50 shrink-0"
                      />
                    )}
                    <div>
                      <p className="font-medium text-black">
                        {item.product?.title ||
                          generateProductCode(
                            item.product?.category?.name,
                            order.order_date,
                            item.product_id
                          )}
                      </p>
                      <p className="text-xs text-neutral-500">
                        Qty: {item.quantity}
                        {item.selected_variant ? ` • ${item.selected_variant}` : ""}
                        {item.product?.category?.name ? ` • ${item.product.category.name}` : ""}
                      </p>
                    </div>
                  </div>
                  <p className="font-mono text-black">
                    {formatNaira(
                      parsePrice(item.unit_price ?? item.product?.price ?? 0) * item.quantity
                    )}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
