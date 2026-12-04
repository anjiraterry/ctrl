import type { Metadata } from "next";
import PageShell from "@/components/layout/PageShell";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How PR3SSCTRL collects, uses, and protects your personal information.",
};

export default function PrivacyPage() {
  return (
    <PageShell title="Privacy Policy" narrow>
      <div className="border border-neutral-200 bg-white p-6 sm:p-8 space-y-5 text-sm text-neutral-700 leading-relaxed">
        <p>
          <strong>PR3SSCTRL</strong> respects your privacy and is committed to protecting the
          personal data you share when browsing our store or placing an order.
        </p>
        <section className="space-y-2">
          <h2 className="font-retro text-sm uppercase text-black">1. Information We Collect</h2>
          <p>
            We collect contact and delivery details (name, email address, phone number, and
            shipping address) solely to process orders, send order updates, and provide customer
            support.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-retro text-sm uppercase text-black">2. Payments</h2>
          <p>
            All card and bank payments are processed securely by Flutterwave. PR3SSCTRL does not
            store raw card numbers or CVV codes on our servers.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="font-retro text-sm uppercase text-black">3. Data Retention &amp; Contact</h2>
          <p>
            To request updates or deletion of your account information, reach out via our contact
            form on the homepage.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
