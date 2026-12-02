import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import pg from "pg";
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
const qs = process.argv.slice(2);
for (const wrap of [false, true]) for (const q0 of qs) {
  const q = wrap ? `School students whose research, projects or skills involve ${q0}` : q0;
  const e = await ai.models.embedContent({ model: process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001", contents: q, config: { outputDimensionality: 768, taskType: "RETRIEVAL_QUERY" } });
  const v = e.embeddings![0].values!; const n = Math.hypot(...v); const lit = `[${v.map((x) => x / n).join(",")}]`;
  const r = await c.query(`select slug, round((embedding <=> $1::vector)::numeric,3) d from "Profile" where embedding is not null order by d limit 5`, [lit]);
  console.log((wrap ? "W " : "  ") + q0.padEnd(34), r.rows.map((x) => `${x.slug.split("-")[0]}:${x.d}`).join("  "));
}
await c.end();
