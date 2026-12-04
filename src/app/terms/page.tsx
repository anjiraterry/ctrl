import type { Metadata } from "next";
import PageShell from "@/components/layout/PageShell";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms of use and purchase conditions for PR3SSCTRL.",
};

export default function TermsPage() {
  return (
    <PageShell title="Terms & Conditions" narrow>
      <div className="border border-neutral-200 bg-white p-6 sm:p-8 space-y-5 text-sm text-neutral-700 leading-relaxed">
        <section className="space-y-2">
          <h2 className="font-retro text-sm uppercase text-black">1. Orders &amp; Pricing</h2>
          <p>
            All prices are listed in Nigerian Naira (₦). Orders are confirmed once payment is
            verified. Availability is subject to stock levels at the time of checkout.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-retro text-sm uppercase text-black">2. Custom &amp; Limited Pieces</h2>
          <p>
            Custom grillz and limited-drop artifacts may require additional crafting or processing
            time prior to dispatch.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-retro text-sm uppercase text-black">3. Intellectual Property</h2>
          <p>
            All PR3SSCTRL branding, product photography, and designs remain the property of
            PR3SSCTRL.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
