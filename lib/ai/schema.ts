import { z } from "zod";
import { SUBJECTS } from "@/lib/site";

const nullableText = (max: number) => z.string().max(max).nullable();

/** What the LLM must return. Also validates the response before saving. */
export const aiProfileSchema = z.object({
  name: nullableText(120).describe("Student's full name exactly as written. null if absent."),
  school: nullableText(160).describe("Current school name. null if absent."),
  grade: nullableText(40).describe('Normalised as "Grade N" (e.g. Class XI / Year 12 / 11th → "Grade 11"), or "Gap Year". null if not stated or inferable from graduation year.'),
  location: nullableText(120).describe("City, Country if stated. null otherwise."),
  email: nullableText(160).describe("Email if present in the source. null otherwise."),
  headline: z.string().max(140).describe("One-line headline (<=120 chars), factual, e.g. 'Grade 11 student researching microplastics in urban lakes'. No hype words."),
  bio: z.string().max(700).describe("2-3 sentence third-person summary using only facts from the source."),
  subjects: z.array(z.enum(SUBJECTS)).max(4).describe("1-4 subject areas from the fixed list that best describe the student's work."),
  skills: z.array(z.string().max(40)).max(12).describe("Up to 12 concrete, deduplicated, canonically-cased skills (e.g. 'Python', 'PCR', 'Data analysis'). No soft-skill fluff."),
  links: z
    .array(z.object({ label: z.string().max(40), url: z.string().max(300) }))
    .max(8)
    .describe("Links that literally appear in the source (GitHub, LinkedIn, portfolio, papers). Never invent URLs."),
  items: z
    .array(
      z.object({
        kind: z.enum(["RESEARCH", "PROJECT"]).describe("RESEARCH = mentored/academic inquiry, paper, experiment, science fair study. PROJECT = something built: app, robot, club initiative, startup."),
        title: z.string().max(140),
        summary: z.string().max(500).describe("1-2 sentences: what was done and the outcome, using only facts in the source."),
        role: nullableText(80),
        mentor: nullableText(120).describe("Mentor / supervisor name if stated."),
        year: nullableText(20),
        url: nullableText(300),
        tags: z.array(z.string().max(30)).max(5),
      }),
    )
    .max(12),
  warnings: z
    .array(z.string().max(200))
    .max(6)
    .describe("Short notes for the student about anything missing, ambiguous or unreadable (e.g. 'Grade not found — please add')."),
});

export type AiProfile = z.infer<typeof aiProfileSchema>;

export const aiProfileJsonSchema = z.toJSONSchema(aiProfileSchema, { target: "draft-7" });
