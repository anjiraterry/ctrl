import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AuthModal from "@/components/modals/AuthModal";
import CheckoutModal from "@/components/modals/CheckoutModal";
import SearchModal from "@/components/modals/SearchModal";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://pr3ssctrl.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "PR3SSCTRL | Steel the Moment",
    template: "%s | PR3SSCTRL",
  },
  description:
    "Curated fashion and lifestyle — jewelry, clothes, decor, accessories, essentials, and artifacts that reboot your look and space.",
  keywords: [
    "PR3SSCTRL",
    "pressctrl",
    "grillz",
    "rings",
    "jewelry",
    "shades",
    "streetwear",
    "fashion",
    "lifestyle",
    "decor",
    "accessories",
    "artifacts",
  ],
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/img/pc2.png",
    apple: "/img/pc2.png",
  },
  openGraph: {
    type: "website",
    siteName: "PR3SSCTRL",
    title: "PR3SSCTRL | Steel the Moment",
    description:
      "Curated fashion and lifestyle — jewelry, clothes, decor, accessories, essentials, and artifacts.",
    images: [{ url: "/img/pc2.png", alt: "PR3SSCTRL" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "PR3SSCTRL | Steel the Moment",
    description:
      "Curated fashion and lifestyle — jewelry, clothes, decor, accessories, essentials, and artifacts.",
    images: ["/img/pc2.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-white text-neutral-900">
        <StoreProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <AuthModal />
          <CheckoutModal />
          <SearchModal />
        </StoreProvider>
      </body>
    </html>
  );
}
