import "server-only";

/** Light-touch enrichment of project links so the LLM has more than a bare URL. */
export async function describeLink(url: string): Promise<string | null> {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return null;
    const gh = u.hostname === "github.com" ? u.pathname.split("/").filter(Boolean) : [];
    if (gh.length >= 2) {
      const [owner, repo] = gh;
      const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
        headers: { Accept: "application/vnd.github+json", "User-Agent": "buildemics-directory" },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return null;
      const j = (await res.json()) as { full_name: string; description: string | null; language: string | null; topics?: string[] };
      let readme = "";
      const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
        headers: { Accept: "application/vnd.github.raw", "User-Agent": "buildemics-directory" },
        signal: AbortSignal.timeout(4000),
      });
      if (r.ok) readme = (await r.text()).slice(0, 1500);
      return `GitHub repo ${j.full_name}: ${j.description ?? ""} (language: ${j.language ?? "n/a"}; topics: ${(j.topics ?? []).join(", ")})\nREADME excerpt:\n${readme}`;
    }
    const res = await fetch(url, { signal: AbortSignal.timeout(4000), headers: { "User-Agent": "buildemics-directory" } });
    if (!res.ok || !res.headers.get("content-type")?.includes("text/html")) return null;
    const html = (await res.text()).slice(0, 200_000);
    const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim();
    const desc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1]?.trim();
    if (!title && !desc) return null;
    return `Web page "${title ?? ""}": ${desc ?? ""}`;
  } catch {
    return null;
  }
}
