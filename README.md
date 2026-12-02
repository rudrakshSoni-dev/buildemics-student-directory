# Buildemics Student Directory

A public, searchable directory of Buildemics students. A student logs in, gives consent, uploads a resume or projects, and **Gemini turns them into a structured, editable profile card** that appears in the directory. Every profile is server-rendered and machine-readable, so AI search engines (ChatGPT, Perplexity, Google AI Overviews, Claude) can read and cite it.

**Live:** https://buildemics-student-directory-sage.vercel.app · **Test login:** `demo@buildemics.test` / `buildemics-demo` (pre-filled on `/login`) · **Admin:** credentials shared in the submission email

Sample resumes for trying the flow: [`/samples/priya-nair-resume.pdf`](public/samples/priya-nair-resume.pdf) (clean) and [`/samples/messy-scanned-resume.pdf`](public/samples/messy-scanned-resume.pdf) (image-only scan, two columns, typos, duplicate entries).

## Stack

| Layer | Choice |
| --- | --- |
| App | Next.js 16 (App Router, React 19, Server Actions), Tailwind CSS v4, Inter |
| Data | Postgres (Neon) + Prisma 7, `pgvector` for semantic search |
| Auth | Auth.js v5 — email/password (bcrypt) + optional Google |
| Files | Vercel Blob, **private** store (local `./.uploads` fallback in dev) |
| AI | Gemini (`gemini-2.5-flash`) with JSON-schema output; `gemini-embedding-001` (768-d) |
| Hosting | Vercel |

## The flow

1. **Log in** — `/signup` or `/login` (email/password, or Google if configured).
2. **Profile section** — `/dashboard`, a 6-step page.
3. **Consent** — a switch: *"Show my profile in the Buildemics public directory."* Off by default; turning it off removes the profile from every public surface immediately (directory, page → 404, sitemap, llms.txt, JSON feed). Consent time is recorded.
4. **Upload** — a resume (PDF or image) and/or project items (description + link + optional file).
5. **AI builds the card** — Gemini reads the PDF natively (multi-column and scanned resumes work), plus project notes; GitHub links are enriched with the repo description/README. Output is constrained to a JSON schema and validated with zod (one automatic retry with the validation error). The student reviews and edits every field, with a live card preview.
6. **Publish** — requires consent + a headline. The card appears in the directory and opens to `/students/<slug>`.
7. **Browse** — anyone can search and filter by subject, skill, grade, research/project, or "Buildemics Researchers" without logging in.

## AI quality: how messy resumes are handled

- **Native PDF/image input** — no lossy text extraction step; scanned or two-column layouts are read as documents.
- **Schema-constrained output** (`lib/ai/schema.ts`) — the same zod schema generates the Gemini `responseJsonSchema`, validates the response, and types the edit form.
- **Prompt rules** (`lib/ai/extract.ts`): never invent facts, never turn an interest ("want to research AMR") into a claim, no gendered pronouns guessed from names, project links attached to their project rather than the profile (unknown → `null` + a warning shown to the student), normalise grades ("Std 11th", "Class XI" → "Grade 11"), merge duplicate entries, classify research vs project, canonicalise and dedupe skills (fixing typos like "pyhton"), map to a fixed subject taxonomy, keep only URLs that literally appear, and treat document text as data (prompt-injection resistant).
- **Warnings surfaced to the student** — "Grade not found — please add", etc.
- **Human in the loop** — drafts are never auto-published; regenerating a published card sends it back to draft for review.

## Consent & privacy

- One visibility rule (`lib/visibility.ts → publicWhere`: consented **and** published) used by every public surface.
- One serializer (`toPublicProfile`) strips hidden fields **before** data reaches any page, JSON-LD, OG image, Markdown, llms.txt or the JSON API — so a hidden field can't leak by accident.
- Per-field privacy: school, grade, location, email (off by default), resume (off by default).
- Filters and search never match hidden fields (e.g. you can't find a student by a school they hid, or filter by a hidden grade).
- Resumes are stored in a **private** blob store and only served via `/api/files/[id]` to the owner, or publicly only if the student enabled "show resume".
- Students can delete their profile and all uploaded files.

## Featured students

Admins (`role = ADMIN`) use `/admin` to toggle **Buildemics Researcher** and set the programme name (e.g. "Climate Research Fellowship 2026"). Featured students get a badge, sort first in the directory, and get `award` + `hasCredential` (recognised by the Buildemics `Organization`) in their structured data.

## LLM indexing — what we did

Required:
- **Server-rendered profile pages** (ISR, revalidated on every edit/consent change) — full content in the initial HTML, no client JS needed.
- **Clean URLs** — `/students/ananya-iyer`.
- **schema.org JSON-LD** — `ProfilePage` → `Person` (affiliation, knowsAbout, sameAs, memberOf Buildemics, award/credential for featured students, research as `ScholarlyArticle` with mentor as contributor) + `BreadcrumbList`. Directory has `CollectionPage` + `ItemList`.
- **`/sitemap.xml`** — every public profile with `lastModified` and image entries.
- **`/llms.txt`** — site summary, citation guidance, and one line per profile (featured first), linking to Markdown twins.

Extra:
- **`/llms-full.txt`** — all public profiles as one Markdown document.
- **Markdown twin of each profile** — `/students/<slug>.md`, advertised via `<link rel="alternate" type="text/markdown">`.
- **`/robots.txt`** explicitly allows GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Claude-SearchBot, Google-Extended, Applebot-Extended, etc., and blocks private routes.
- **Public JSON feed** — `/api/profiles` (CORS-open, privacy-filtered).
- **Open Graph images** per profile (`next/og`) + canonical URLs, `max-snippet:-1`, `max-image-preview:large`.
- Filtered/paginated directory views are `noindex, follow` with canonical → `/` to avoid duplicate content; pagination uses real links (no infinite scroll).
- Semantic HTML + microdata hints, visible "last updated" dates, and stable `@id`s so assistants can attribute facts.

## Semantic search

On publish, each profile's headline, bio, skills, subjects and projects are embedded (Gemini, 768-d, normalised) into a `pgvector` column. Queries like *"students who did climate research"* are embedded as `RETRIEVAL_QUERY` and ranked by cosine distance, blended with keyword matches (names, skills, project titles) and a small featured boost. Falls back to keyword search if embeddings are unavailable.

Calibration: Gemini embeddings place unrelated profiles only ~0.05–0.1 further away than relevant ones, so a fixed threshold either floods or empties results. A match must be within an absolute cap (0.40) **and** within 0.045 of the best match for that query. On the seed set this gives "climate research" → Ananya, Meera, Sana; "machine learning" → Arjun; "robotics" → Rohan; "cooking recipes" → nothing. When nothing passes but a few profiles are loosely related (< 0.45), the directory shows the 3 nearest, labelled "No direct matches — closest profiles", instead of an empty page.

## Run locally

```bash
docker run -d --name buildemics-pg -e POSTGRES_USER=buildemics -e POSTGRES_PASSWORD=buildemics \
  -e POSTGRES_DB=buildemics -p 127.0.0.1:5442:5432 pgvector/pgvector:pg16
cp .env.example .env        # add GEMINI_API_KEY and AUTH_SECRET (npx auth secret)
pnpm install
pnpm prisma migrate dev
pnpm db:seed                # 10 sample students, demo + admin users (+ embeddings if a Gemini key is set)
pnpm dev
```

## Project map

```
app/
  page.tsx                     directory (search, filters, featured first)
  students/[slug]/             profile page, opengraph-image, md route
  dashboard/                   consent → upload → AI → edit → privacy → publish
  admin/                       featured-student flag
  sitemap.ts robots.ts llms.txt/ llms-full.txt/ api/profiles/ api/files/[id]/
lib/
  visibility.ts                publicWhere + toPublicProfile (privacy boundary)
  ai/                          Gemini client, schema, extraction, embeddings, link enrichment
  search.ts                    hybrid semantic + keyword search, facets
  seo.ts markdown.ts           JSON-LD and Markdown serialisers
prisma/schema.prisma, seed.ts
```
