import type { Metadata } from "next";
import PageShell from "@/components/layout/PageShell";

export const metadata: Metadata = {
  title: "Shipping & Delivery",
  description: "Delivery zones, timelines, and shipping fees for PR3SSCTRL.",
};

export default function ShippingPage() {
  return (
    <PageShell title="Shipping & Delivery" narrow>
      <div className="border border-neutral-200 bg-white p-6 sm:p-8 space-y-5 text-sm text-neutral-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-retro text-sm uppercase text-black">1. Abuja &amp; Nationwide Delivery</h2>
          <p>
            Orders within Abuja (FCT) typically arrive within 1–2 business days after dispatch.
            Interstate deliveries across Nigeria typically arrive within 2–5 business days.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-retro text-sm uppercase text-black">2. International Shipping</h2>
          <p>
            International delivery fees are calculated at checkout based on your selected zone.
            Customs duties or local taxes, where applicable, are the responsibility of the
            recipient.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-retro text-sm uppercase text-black">3. Order Tracking</h2>
          <p>
            Once shipped, tracking numbers are emailed to you and visible on your Track Orders page.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
