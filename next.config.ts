import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Opt-in self-contained build for shared hosting (cPanel "Setup Node.js
  // App" on Yegara): `npm run build:standalone` emits .next/standalone with
  // its own server.js and only the node_modules it needs, so the host never
  // has to run `npm install` or `next build` itself. Plain `next build` /
  // `next start` / `next dev` are unaffected. See docs/v2/DEPLOY-YEGARA.md.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,

  // Lets `next dev`'s HMR websocket connect when the app is reached through
  // a local tunnel (ngrok, Cloudflare Tunnel, etc.) rather than
  // localhost directly -- needed for testing provider webhooks (e.g.
  // Chapa, see README.md's Phase 8 section) that require a public URL.
  // Without this, Next.js blocks the cross-origin /_next/hmr request and
  // the dev client's failed reconnect loop can interfere with page
  // interactivity. Harmless in production (next build/start don't use HMR).
  allowedDevOrigins: ["*.ngrok-free.app", "*.ngrok-free.dev", "*.ngrok.io", "*.ngrok.app"],

  // Security headers on every response. Kept to rules that can't break
  // payments, sign-in or images: no framing (clickjacking), no MIME
  // sniffing, no <base>/<object> tricks, HTTPS remembered for 180 days
  // (subdomains not included, so staging isn't forced), and no camera,
  // microphone or location access for any page.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Strict-Transport-Security", value: "max-age=15552000" }]
            : []),
        ],
      },
    ];
  },

  experimental: {
    serverActions: {
      // Forms post files through Server Actions: expert photos (3 MB cap),
      // bank-transfer receipts and company licences (5 MB cap). The 1 MB default rejected
      // most phone photos before they reached the upload code.
      bodySizeLimit: "6mb",
      // Same-origin is always allowed; these cover the hosting proxy
      // reporting the public host differently.
      allowedOrigins: ["pivotroom.africa", "www.pivotroom.africa", "staging.pivotroom.africa"],
    },
  },
};

export default nextConfig;
