import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              process.env.NODE_ENV === "production"
                ? "script-src 'self' 'unsafe-inline' https://checkout.flutterwave.com https://*.flutterwave.com"
                : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.flutterwave.com https://*.flutterwave.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: blob: https://*.supabase.co https://*.flutterwave.com https://images.unsplash.com",
              "font-src 'self' data: https://fonts.gstatic.com",
              "connect-src 'self' https://*.supabase.co https://api.flutterwave.com https://checkout.flutterwave.com https://*.flutterwave.com https://photon.komoot.io",
              "frame-src 'self' https://checkout.flutterwave.com https://*.flutterwave.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/products/grillz", destination: "/jewelry/grillz", permanent: true },
      { source: "/products/rings", destination: "/jewelry/rings", permanent: true },
      { source: "/products/chains", destination: "/jewelry/chains", permanent: true },
      { source: "/products/earrings", destination: "/jewelry/earrings", permanent: true },
      { source: "/products/shades", destination: "/accessories/shades", permanent: true },
      { source: "/products/belts", destination: "/accessories", permanent: true },
      { source: "/products/jewelry", destination: "/jewelry", permanent: true },
      { source: "/products/clothes", destination: "/clothes", permanent: true },
      { source: "/products/decor", destination: "/decor", permanent: true },
      { source: "/products/accessories", destination: "/accessories", permanent: true },
      { source: "/products/essentials", destination: "/essentials", permanent: true },
      { source: "/products/artifacts", destination: "/artifacts", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  turbopack: {
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
