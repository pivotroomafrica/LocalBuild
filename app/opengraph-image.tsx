import { ImageResponse } from "next/og";

export const alt = "Pivotroom.Africa: find verified B2B partners and senior experts in Ethiopia";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const MARK =
  "M81.86 159.82A51.25 51.25 0 1 1 94.83 77.92L121.17 104.26A12.75 12.75 0 0 1 103.14 122.29L85.36 104.51A12.75 12.75 0 0 0 67.33 122.54L93.67 148.88A51.25 51.25 0 1 0 106.64 66.98";

/** The preview shown when a Pivotroom link is shared (LinkedIn, Telegram, WhatsApp, X). */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#0D0F12",
          color: "#FFFFFF",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="72" height="72" viewBox="0 0 190 220">
            <path d={MARK} fill="none" stroke="#FFFFFF" strokeWidth="13" />
            <circle cx="50.25" cy="23" r="23.5" fill="#FFFFFF" />
            <circle cx="138.25" cy="23" r="23.5" fill="#FFFFFF" />
          </svg>
          <div style={{ fontSize: 44, fontWeight: 700 }}>Pivotroom.Africa</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, maxWidth: 980 }}>
            Find verified B2B partners and senior experts in Ethiopia
          </div>
          <div style={{ fontSize: 30, color: "#B8BEC8" }}>
            Distributors · Suppliers · Buyers · Financing · Experts
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 26, color: "#8A919C" }}>
          Tell Pivotroom what your business needs. New matches every Monday.
        </div>
      </div>
    ),
    size,
  );
}
