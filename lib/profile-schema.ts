import { z } from "zod";

const optText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null)
    .nullable();

const url = z
  .string()
  .trim()
  .max(300)
  .transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v))
  .pipe(z.union([z.literal(""), z.url({ protocol: /^https?$/ })]));

export const editableProjectSchema = z.object({
  kind: z.enum(["RESEARCH", "PROJECT"]),
  title: z.string().trim().min(1, "Every project needs a title").max(140),
  summary: z.string().trim().max(600).default(""),
  role: optText(80),
  mentor: optText(120),
  year: optText(20),
  url: url.transform((v) => v || null).nullable(),
  tags: z.array(z.string().trim().min(1).max(30)).max(6).default([]),
});

/** What the student can edit in the dashboard. Shared by client form and server action. */
export const editableProfileSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  school: optText(160),
  grade: optText(40),
  headline: optText(140),
  bio: optText(800),
  location: optText(120),
  contactEmail: z
    .string()
    .trim()
    .max(160)
    .transform((v) => v || null)
    .pipe(z.email("Contact email looks invalid").nullable()),
  subjects: z.array(z.string()).max(4),
  skills: z.array(z.string().trim().min(1).max(40)).max(15),
  links: z.array(z.object({ label: z.string().trim().max(40), url })).max(8).transform((l) => l.filter((x) => x.url)),
  projects: z.array(editableProjectSchema).max(15),
  showSchool: z.boolean(),
  showGrade: z.boolean(),
  showLocation: z.boolean(),
  showEmail: z.boolean(),
  showResume: z.boolean(),
});

export type EditableProfile = z.input<typeof editableProfileSchema>;
