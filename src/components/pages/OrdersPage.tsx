"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import { useOrders } from "@/hooks/useOrders";
import { formatNaira, parsePrice } from "@/lib/price";
import { formatOrderCode, generateProductCode } from "@/lib/ids";
import { Order } from "@/types";
import PageShell from "@/components/layout/PageShell";
import Pagination from "@/components/ui/Pagination";
import RetroLoader from "@/components/ui/RetroLoader";
import { paginateItems } from "@/lib/pagination";

const TRACKING_STEPS = ["Pending", "Processing", "Shipped", "Delivered"] as const;

function VerifiedEmailBanner() {
  const searchParams = useSearchParams();
  const [dismissed, setDismissed] = useState(false);
  const v = searchParams.get("verified");

  if (dismissed || !v) return null;

  const notice =
    v === "1"
      ? {
          text: "Email verified! Any past guest orders with this address are now linked to your account.",
          tone: "success" as const,
        }
      : v === "expired"
      ? {
          text: "Your verification link has expired. You can request a new one in Profile Settings.",
          tone: "error" as const,
        }
      : v === "invalid" || v === "error"
      ? {
          text: "That email verification link is invalid or has already been used.",
          tone: "error" as const,
        }
      : null;

  if (!notice) return null;

  return (
    <div
      className={`mb-6 p-4 border text-sm flex items-center justify-between gap-4 ${
        notice.tone === "success"
          ? "bg-green-50 border-green-200 text-green-800"
          : "bg-red-50 border-red-200 text-red-700"
      }`}
    >
      <span>{notice.text}</span>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="text-xs underline cursor-pointer shrink-0"
      >
        Dismiss
      </button>
    </div>
  );
}

export default function OrdersPage() {
  const { user, authLoading, setIsAuthOpen } = useStore();
  const { orders, fetching, error } = useOrders();
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [page, setPage] = useState(1);

  if (authLoading || fetching) {
    return (
      <PageShell title="My Orders & Tracking">
        <RetroLoader label="LOADING_ORDERS" />
      </PageShell>
    );
  }

  if (!user && orders.length === 0) {
    return (
      <PageShell title="Track Your Orders">
        <div className="py-10 flex flex-col items-center justify-center text-center space-y-4">
          <p className="text-sm text-neutral-600 max-w-md">
            Orders placed from this browser appear here automatically, or sign in to view your full order history.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/products/all"
              className="px-6 py-2.5 border border-neutral-900 text-neutral-900 hover:bg-neutral-900 hover:text-white font-semibold text-sm transition-colors"
            >
              BROWSE CATALOG
            </Link>
            <button
              type="button"
              onClick={() => setIsAuthOpen(true)}
              className="px-6 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold text-sm cursor-pointer"
            >
              LOGIN / SIGNUP
            </button>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="My Orders & Tracking">
      <div className="flex justify-end mb-6">
        <Link href="/products/all" className="text-sm text-[#0066FF] hover:underline">
          Continue Shopping
        </Link>
      </div>

      <Suspense fallback={null}>
        <VerifiedEmailBanner />
      </Suspense>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="border border-neutral-200 p-10 text-center space-y-4">
          <p className="text-neutral-600 text-sm">You haven&apos;t placed any orders yet.</p>
          <Link
            href="/products/all"
            className="inline-block px-6 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold"
          >
            BROWSE CATALOG
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {paginateItems(orders, page, 10).items.map((order) => {
            const deliveryStatus = order.delivery_status || "Pending";
            const isCancelled = deliveryStatus === "Cancelled";
            const activeStep = TRACKING_STEPS.indexOf(
              deliveryStatus as (typeof TRACKING_STEPS)[number]
            );

            return (
              <div
                key={order.order_id}
                className="border border-neutral-200 bg-white p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-100 pb-4">
                  <div>
                    <div className="text-xs text-neutral-500">ORDER ID</div>
                    <Link
                      href={`/orders/${order.order_id}`}
                      className="font-mono text-sm font-semibold text-neutral-800 hover:text-black hover:underline"
                    >
                      {formatOrderCode(
                        order.order_id,
                        order.order_date,
                        order.order_items?.[0]?.product?.category?.name || "MIX"
                      )}
                    </Link>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">DATE</div>
                    <div className="text-sm">
                      {new Date(order.order_date).toLocaleDateString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-neutral-500">TOTAL</div>
                    <div className="font-retro text-base text-[#0066FF]">
                      {formatNaira(order.total_amount)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {order.payment_status === "Pending" && !isCancelled && (
                      <Link
                        href={`/orders/${order.order_id}`}
                        className="px-3 py-1 bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold uppercase transition-colors"
                      >
                        Complete Payment
                      </Link>
                    )}
                    {order.payment_status === "Paid" && (
                      <button
                        type="button"
                        onClick={() => setReceiptOrder(order)}
                        className="px-3 py-1 border border-neutral-900 text-neutral-900 hover:bg-neutral-900 hover:text-white text-xs font-semibold uppercase cursor-pointer transition-colors"
                      >
                        View / Print Receipt
                      </button>
                    )}
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold ${
                        order.payment_status === "Paid"
                          ? "bg-[#0066FF]/15 text-[#0052CC]"
                          : order.payment_status === "Refunded"
                          ? "bg-neutral-200 text-neutral-800"
                          : order.payment_status === "Failed" ||
                            order.payment_status === "Paid_Oversold"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      Payment: {order.payment_status}
                    </span>
                    <span
                      className={`px-2.5 py-1 text-xs font-semibold ${
                        isCancelled
                          ? "bg-red-100 text-red-700"
                          : "bg-neutral-100 text-neutral-800"
                      }`}
                    >
                      {deliveryStatus}
                    </span>
                  </div>
                </div>

                {/* Tracking Progress */}
                {!isCancelled && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-neutral-500">
                      <span>Delivery Progress</span>
                      {order.tracking_number && (
                        <span className="font-mono text-neutral-800">
                          Tracking #: {order.tracking_number}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {TRACKING_STEPS.map((step, idx) => {
                        const completed = activeStep >= idx;
                        return (
                          <div key={step} className="space-y-1.5">
                            <div
                              className={`h-2 w-full ${
                                completed ? "bg-[#0066FF]" : "bg-neutral-200"
                              }`}
                            />
                            <div
                              className={`text-[11px] font-semibold ${
                                completed ? "text-[#0066FF]" : "text-neutral-400"
                              }`}
                            >
                              {step}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Order Items */}
                <div className="space-y-3 pt-2">
                  {(order.order_items ?? []).map((item) => (
                    <div
                      key={item.order_item_id}
                      className="flex items-center justify-between gap-4 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.product?.img || "/img/pc2.png"}
                          alt={item.product?.title || "Product"}
                          className="w-12 h-12 object-cover bg-neutral-50 border border-neutral-100"
                        />
                        <div>
                          {item.product && item.product.is_active !== false ? (
                            <Link
                              href={`/product/${item.product_id}`}
                              className="font-medium uppercase hover:text-[#0066FF]"
                            >
                              {item.product.title}
                            </Link>
                          ) : (
                            <span className="font-medium uppercase text-neutral-700">
                              {item.product?.title ||
                                generateProductCode(
                                  item.product?.category?.name,
                                  order.order_date,
                                  item.product_id
                                )}
                              {item.product ? " (Archived)" : ""}
                            </span>
                          )}
                          <div className="text-xs text-neutral-500">
                            Qty: {item.quantity}
                            {item.selected_variant ? ` • ${item.selected_variant}` : ""}
                          </div>
                        </div>
                      </div>
                      {(item.unit_price != null || item.product?.price) && (
                        <div className="font-retro text-sm">
                          {formatNaira(
                            parsePrice(item.unit_price ?? item.product?.price ?? 0) * item.quantity
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          {(() => {
            const paged = paginateItems(orders, page, 10);
            return (
              <Pagination
                currentPage={paged.page}
                totalPages={paged.totalPages}
                totalItems={paged.totalItems}
                pageSize={paged.pageSize}
                onPageChange={setPage}
              />
            );
          })()}
        </div>
      )}

      {receiptOrder && (
        <div
          className="fixed inset-0 z-[3000] bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            className="bg-white w-full max-w-lg p-6 sm:p-8 shadow-2xl space-y-5 text-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-neutral-200 pb-4">
              <div>
                <div className="font-retro text-xl text-[#0066FF]">PR3SSCTRL</div>
                <div className="text-xs text-neutral-500 uppercase mt-0.5">Official Receipt</div>
              </div>
              <div className="text-right text-xs text-neutral-500">
                <div>{new Date(receiptOrder.order_date).toLocaleDateString()}</div>
                <div className="font-mono">
                  {formatOrderCode(
                    receiptOrder.order_id,
                    receiptOrder.order_date,
                    receiptOrder.order_items?.[0]?.product?.category?.name || "MIX"
                  )}
                </div>
              </div>
            </div>

            {(receiptOrder.customer_name || receiptOrder.customer_email) && (
              <div className="text-xs text-neutral-600 space-y-0.5">
                <div className="font-semibold text-neutral-900">Billed / Shipped To:</div>
                {receiptOrder.customer_name && <div>{receiptOrder.customer_name}</div>}
                {receiptOrder.customer_email && <div>{receiptOrder.customer_email}</div>}
                {receiptOrder.delivery_address && (
                  <div>
                    {receiptOrder.delivery_address}, {receiptOrder.delivery_city}{" "}
                    {receiptOrder.delivery_country}
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-b border-neutral-200 py-3 space-y-2">
              {(receiptOrder.order_items ?? []).map((item) => (
                <div key={item.order_item_id} className="flex justify-between text-xs">
                  <span className="uppercase">
                    {item.quantity}x{" "}
                    {item.product?.title ||
                      generateProductCode(
                        item.product?.category?.name,
                        receiptOrder.order_date,
                        item.product_id
                      )}
                  </span>
                  <span className="font-semibold">
                    {item.unit_price != null || item.product?.price
                      ? formatNaira(
                          parsePrice(item.unit_price ?? item.product?.price ?? 0) * item.quantity
                        )
                      : "—"}
                  </span>
                </div>
              ))}
            </div>

            {(() => {
              const itemsSubtotal = (receiptOrder.order_items ?? []).reduce(
                (sum, item) =>
                  sum + parsePrice(item.unit_price ?? item.product?.price ?? 0) * item.quantity,
                0
              );
              const discountAmt = Number(receiptOrder.discount_amount ?? 0);
              const deliveryFee =
                receiptOrder.delivery_fee ??
                Math.max(0, Number(receiptOrder.total_amount) - itemsSubtotal + discountAmt);
              return (
                <>
                  {discountAmt > 0 && (
                    <div className="flex items-center justify-between text-xs text-green-700">
                      <span>
                        DISCOUNT{receiptOrder.coupon_code ? ` (${receiptOrder.coupon_code})` : ""}
                      </span>
                      <span className="font-mono">-{formatNaira(discountAmt)}</span>
                    </div>
                  )}
                  {deliveryFee > 0 && (
                    <div className="flex items-center justify-between text-xs text-neutral-600">
                      <span>DELIVERY FEE</span>
                      <span className="font-mono">{formatNaira(deliveryFee)}</span>
                    </div>
                  )}
                </>
              );
            })()}

            <div className="flex items-center justify-between font-bold text-base">
              <span>TOTAL PAID</span>
              <span className="font-retro text-[#0066FF]">
                {formatNaira(receiptOrder.total_amount)}
              </span>
            </div>

            <div className="flex gap-3 pt-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold text-xs uppercase cursor-pointer"
              >
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="px-5 py-2.5 border border-neutral-300 hover:border-black text-xs font-semibold uppercase cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}
