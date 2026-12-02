import { ImageResponse } from "next/og";
import { OG_SIZE, OgWordmark, ogFonts } from "@/lib/og";

export const alt = "Buildemics Student Directory";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          fontFamily: "Inter",
          background: "linear-gradient(135deg, #BA8CEE 0%, #5C1FD0 55%, #2F1AA3 100%)",
          color: "white",
        }}
      >
        <div style={{ display: "flex", background: "white", borderRadius: 18, padding: "14px 22px", alignSelf: "flex-start" }}>
          <OgWordmark />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 78, fontWeight: 600, letterSpacing: -3, lineHeight: 1.04 }}>School students doing real research.</div>
          <div style={{ fontSize: 32, opacity: 0.85 }}>Browse research, projects and skills — the Buildemics Student Directory.</div>
        </div>
      </div>
    ),
    { ...size, fonts: await ogFonts() },
  );
}
