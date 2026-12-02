import { readFile } from "node:fs/promises";
import path from "node:path";

export const OG_SIZE = { width: 1200, height: 630 };

export async function ogFonts() {
  const dir = path.join(process.cwd(), "assets/fonts");
  const [regular, semibold] = await Promise.all([
    readFile(path.join(dir, "Inter-Regular.woff")),
    readFile(path.join(dir, "Inter-SemiBold.woff")),
  ]);
  return [
    { name: "Inter", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: semibold, weight: 600 as const, style: "normal" as const },
  ];
}

export function OgWordmark() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          background: "linear-gradient(135deg, #BA8CEE, #2F1AA3)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          fontSize: 26,
          fontWeight: 600,
        }}
      >
        B
      </div>
      <div style={{ display: "flex", fontSize: 26, fontWeight: 600, color: "#252829" }}>
        Buildemics<span style={{ color: "#6B7174", fontWeight: 400, marginLeft: 8 }}>Students</span>
      </div>
    </div>
  );
}
