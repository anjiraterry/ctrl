import type { Metadata } from "next";
import PageShell from "@/components/layout/PageShell";

export const metadata: Metadata = {
  title: "Returns & Refunds",
  description: "Return, exchange, and refund policy for PR3SSCTRL orders.",
};

export default function ReturnsPage() {
  return (
    <PageShell title="Returns & Refunds" narrow>
      <div className="border border-neutral-200 bg-white p-6 sm:p-8 space-y-5 text-sm text-neutral-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-retro text-sm uppercase text-black">1. Eligibility</h2>
          <p>
            Unworn, unused items in their original packaging may be eligible for return or exchange
            within 7 days of delivery. Custom-fitted grillz and personalized pieces are final sale
            unless defective on arrival.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-retro text-sm uppercase text-black">2. Damaged or Incorrect Items</h2>
          <p>
            If your order arrives damaged or incorrect, contact us within 48 hours of delivery with
            your order code and clear photos so we can arrange a replacement or refund.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
