import { ImageResponse } from "next/og";
import { getPublicProfile } from "@/lib/search";
import { initials } from "@/lib/visibility";
import { OG_SIZE, OgWordmark, ogFonts } from "@/lib/og";

export const alt = "Buildemics student profile";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPublicProfile(slug);
  const fonts = await ogFonts();
  const name = p?.name ?? "Buildemics student";
  const meta = p ? [p.grade, p.school].filter(Boolean).join(" · ") : "";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#F1F5F6", fontFamily: "Inter", padding: 48 }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            background: "white",
            borderRadius: 36,
            padding: 56,
            boxShadow: "0 0 0 1px #E3E7E9",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 14, background: "linear-gradient(90deg, #BA8CEE, #5C1FD0, #2F1AA3)" }} />
          <OgWordmark />
          <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 52 }}>
            <div
              style={{
                width: 128,
                height: 128,
                borderRadius: 999,
                background: "#F4F2FF",
                color: "#5C1FD0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 50,
                fontWeight: 600,
                boxShadow: "inset 0 0 0 2px #DCCBFA",
              }}
            >
              {initials(name)}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
              <div style={{ fontSize: 60, fontWeight: 600, color: "#252829", letterSpacing: -2, lineHeight: 1.05 }}>{name}</div>
              {meta && <div style={{ fontSize: 28, color: "#6B7174" }}>{meta}</div>}
            </div>
          </div>
          {p?.headline && (
            <div style={{ marginTop: 32, fontSize: 32, color: "#4A4F52", lineHeight: 1.35, display: "flex" }}>
              {p.headline.length > 110 ? `${p.headline.slice(0, 107)}…` : p.headline}
            </div>
          )}
          <div style={{ marginTop: "auto", display: "flex", alignItems: "center", gap: 12 }}>
            {p?.isFeatured && (
              <div
                style={{
                  display: "flex",
                  padding: "10px 22px",
                  borderRadius: 999,
                  background: "linear-gradient(90deg, #BA8CEE, #2F1AA3)",
                  color: "white",
                  fontSize: 24,
                  fontWeight: 600,
                }}
              >
                Buildemics Researcher
              </div>
            )}
            {(p?.skills ?? []).slice(0, p?.isFeatured ? 3 : 4).map((s) => (
              <div key={s} style={{ display: "flex", padding: "10px 20px", borderRadius: 999, background: "#F4F2FF", color: "#2F1AA3", fontSize: 24 }}>
                {s}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
