import { ImageResponse } from "next/og";

export const alt = "Doth. Describe it. Doth builds it, runs it and hosts it.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const RIBBON = ["#C8F542", "#4ADE80", "#10B981", "#043927"];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#F4F2EC" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "72px 80px", color: "#052E20" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <svg width="72" height="72" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="9" fill="#043927" />
              <path d="M11 9H19.5C24.2 9 28 12.8 28 17.5V18.5C28 23.2 24.2 27 19.5 27H11V9Z" stroke="#F4F2EC" strokeWidth="2.6" />
              <circle cx="17.5" cy="18" r="3" fill="#C8F542" />
            </svg>
            <span style={{ fontSize: 56, fontWeight: 700, letterSpacing: "-0.03em" }}>Doth</span>
          </div>
          <div style={{ marginTop: "auto", fontSize: 76, fontWeight: 600, lineHeight: 1.04, letterSpacing: "-0.035em", maxWidth: 960 }}>
            Built for ideas that can&apos;t wait on a development team.
          </div>
        </div>
        {RIBBON.map((c) => (
          <div key={c} style={{ height: 14, background: c }} />
        ))}
      </div>
    ),
    { ...size },
  );
}
