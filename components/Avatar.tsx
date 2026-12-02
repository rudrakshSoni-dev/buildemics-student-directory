import { initials } from "@/lib/visibility";

const PALETTE = [
  ["#F4F2FF", "#5C1FD0"],
  ["#EDE4FC", "#2F1AA3"],
  ["#E9F2FF", "#2F1AA3"],
  ["#F3EAFE", "#5C1FD0"],
] as const;

export function Avatar({ name, size = 48 }: { name: string; size?: number }) {
  const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length;
  const [bg, fg] = PALETTE[idx]!;
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.36, boxShadow: "inset 0 0 0 1px #DCCBFA" }}
    >
      {initials(name)}
    </span>
  );
}
