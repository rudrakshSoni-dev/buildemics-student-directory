export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");

export const SITE_NAME = "Buildemics Student Directory";
export const SITE_DESCRIPTION =
  "A public directory of Buildemics students — school students doing real research with PhD mentors. Browse their research, projects and skills.";

export const absoluteUrl = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/** Fixed subject taxonomy shared by the AI extractor, filters and seed data. */
export const SUBJECTS = [
  "Biology",
  "Chemistry",
  "Physics",
  "Computer Science & AI",
  "Mathematics",
  "Environment & Climate",
  "Economics",
  "Psychology & Neuroscience",
  "Engineering",
  "Medicine & Health",
  "Humanities & Social Science",
] as const;

export const GRADES = ["Grade 8", "Grade 9", "Grade 10", "Grade 11", "Grade 12", "Gap Year"] as const;
