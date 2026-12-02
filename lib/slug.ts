import { randomBytes } from "node:crypto";

export function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

/** Clean, stable URL: `/students/aarav-mehta-3f9k`. */
export function makeSlug(name: string) {
  const base = slugify(name) || "student";
  const suffix = randomBytes(3).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "x").slice(0, 4);
  return `${base}-${suffix}`;
}
