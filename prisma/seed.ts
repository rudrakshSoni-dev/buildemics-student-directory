/**
 * Seeds 10 sample students (4 featured Buildemics Researchers), a reviewer demo
 * login with an empty profile, and an admin. Idempotent: re-running upserts.
 *
 *   pnpm db:seed
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { GoogleGenAI } from "@google/genai";
import { PrismaClient, type ProjectKind } from "../lib/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

type SeedProject = { kind: ProjectKind; title: string; summary: string; role?: string; mentor?: string; year?: string; url?: string; tags: string[] };
type SeedStudent = {
  slug: string;
  name: string;
  email: string;
  school: string;
  grade: string;
  location: string;
  headline: string;
  bio: string;
  subjects: string[];
  skills: string[];
  links: { label: string; url: string }[];
  featured?: string; // programme name
  hide?: Partial<Record<"showSchool" | "showGrade" | "showLocation", boolean>>;
  projects: SeedProject[];
};

const STUDENTS: SeedStudent[] = [
  {
    slug: "ananya-iyer",
    name: "Ananya Iyer",
    email: "ananya.iyer@example.com",
    school: "National Public School, Indiranagar",
    grade: "Grade 12",
    location: "Bengaluru, India",
    headline: "Grade 12 student modelling urban heat islands in Bengaluru with satellite data",
    bio: "Ananya studies how Bengaluru's loss of lakes and tree cover changes local temperatures. Working with a PhD mentor in climate science, she combined Landsat imagery with ward-level land-use data to map heat hotspots. She also leads her school's environment club.",
    subjects: ["Environment & Climate", "Computer Science & AI"],
    skills: ["Python", "Google Earth Engine", "Remote sensing", "QGIS", "Data visualisation", "Scientific writing"],
    links: [{ label: "GitHub", url: "https://github.com/example-ananya" }],
    featured: "Climate Research Fellowship 2026",
    projects: [
      {
        kind: "RESEARCH",
        title: "Mapping urban heat islands across Bengaluru wards (2014–2025)",
        summary: "Used Landsat 8 land-surface temperature and NDVI to show wards that lost >30% tree cover warmed by up to 2.1°C more than the city average. Paper submitted to a student research journal.",
        role: "Lead researcher",
        mentor: "Dr. Kavya Raman, PhD (Atmospheric Science)",
        year: "2026",
        tags: ["Climate", "Remote sensing", "Urban planning"],
      },
      {
        kind: "PROJECT",
        title: "CoolSchools — shade audit toolkit",
        summary: "A simple survey and map that helped 6 schools identify playgrounds needing shade; 40 saplings planted.",
        role: "Founder",
        year: "2025",
        tags: ["Community", "Sustainability"],
      },
    ],
  },
  {
    slug: "arjun-mehta",
    name: "Arjun Mehta",
    email: "arjun.mehta@example.com",
    school: "Delhi Public School, R.K. Puram",
    grade: "Grade 11",
    location: "New Delhi, India",
    headline: "Building low-cost machine-learning tools to detect crop disease from leaf photos",
    bio: "Arjun builds computer-vision models for small farmers. Under a Buildemics mentor from IIT Delhi he trained a lightweight CNN that identifies five common wheat diseases from phone photos and runs offline.",
    subjects: ["Computer Science & AI", "Biology"],
    skills: ["Python", "PyTorch", "Computer vision", "TensorFlow Lite", "Data labelling", "Android"],
    links: [
      { label: "GitHub", url: "https://github.com/example-arjun" },
      { label: "Demo", url: "https://example.com/leafscan" },
    ],
    featured: "AI Research Programme 2026",
    projects: [
      {
        kind: "RESEARCH",
        title: "Offline wheat-disease detection with MobileNetV3",
        summary: "Built a 4,200-image dataset from Punjab fields and reached 91% accuracy on 5 disease classes with a 6 MB model that runs on entry-level phones.",
        mentor: "Rohit Sharma, PhD candidate (IIT Delhi)",
        year: "2026",
        tags: ["Machine learning", "Agriculture", "Edge AI"],
      },
      {
        kind: "PROJECT",
        title: "LeafScan Android app",
        summary: "Wrapped the model in an Android app with Hindi and Punjabi UI; piloted with 25 farmers.",
        role: "Developer",
        year: "2026",
        tags: ["Android", "Accessibility"],
      },
    ],
  },
  {
    slug: "zara-khan",
    name: "Zara Khan",
    email: "zara.khan@example.com",
    school: "The Cathedral & John Connon School",
    grade: "Grade 12",
    location: "Mumbai, India",
    headline: "Investigating gut-microbiome changes in adolescents with irregular sleep",
    bio: "Zara is interested in how sleep and diet shape adolescent health. With a Buildemics mentor in microbiology she designed a survey-based study and a literature review on circadian disruption and gut bacteria.",
    subjects: ["Biology", "Medicine & Health", "Psychology & Neuroscience"],
    skills: ["Literature review", "Survey design", "R", "Statistics", "Scientific writing"],
    links: [{ label: "LinkedIn", url: "https://www.linkedin.com/in/example-zara" }],
    featured: "Life Sciences Research Programme 2025",
    projects: [
      {
        kind: "RESEARCH",
        title: "Sleep irregularity and gut-microbiome diversity in teenagers: a systematic review",
        summary: "Reviewed 38 studies; found consistent links between social jet-lag and reduced microbial diversity, and proposed a school-based follow-up study.",
        mentor: "Dr. Meera Pillai, PhD (Microbiology)",
        year: "2025",
        tags: ["Microbiome", "Sleep", "Public health"],
      },
    ],
  },
  {
    slug: "rohan-das",
    name: "Rohan Das",
    email: "rohan.das@example.com",
    school: "South Point High School",
    grade: "Grade 10",
    location: "Kolkata, India",
    headline: "Grade 10 maker exploring robotics and renewable micro-grids",
    bio: "Rohan builds hardware projects around clean energy. He designed a solar-powered irrigation controller and is learning control systems through robotics competitions.",
    subjects: ["Engineering", "Environment & Climate"],
    skills: ["Arduino", "C++", "CAD", "Soldering", "Solar PV"],
    links: [{ label: "Portfolio", url: "https://example.com/rohan" }],
    projects: [
      {
        kind: "PROJECT",
        title: "Solar irrigation controller",
        summary: "Arduino-based controller using soil-moisture sensors that cut water use by ~35% in a school garden trial.",
        role: "Builder",
        year: "2025",
        tags: ["Hardware", "Solar", "IoT"],
      },
      {
        kind: "PROJECT",
        title: "FIRST Tech Challenge — drivetrain lead",
        summary: "Designed the mecanum drivetrain for a regional FTC team that reached the state finals.",
        role: "Drivetrain lead",
        year: "2026",
        tags: ["Robotics"],
      },
    ],
  },
  {
    slug: "meera-krishnan",
    name: "Meera Krishnan",
    email: "meera.k@example.com",
    school: "Chettinad Vidyashram",
    grade: "Grade 12",
    location: "Chennai, India",
    headline: "Researching how monsoon variability affects groundwater in coastal Tamil Nadu",
    bio: "Meera combines hydrology and data analysis to study water security. Her Buildemics project analysed 20 years of well-level data to understand saltwater intrusion along the Chennai coast.",
    subjects: ["Environment & Climate", "Mathematics"],
    skills: ["Python", "Pandas", "Time-series analysis", "GIS", "Hydrology"],
    links: [{ label: "GitHub", url: "https://github.com/example-meera" }],
    featured: "Climate Research Fellowship 2025",
    projects: [
      {
        kind: "RESEARCH",
        title: "Monsoon variability and saltwater intrusion in Chennai's coastal aquifers",
        summary: "Linked weak-monsoon years to a measurable rise in groundwater salinity at 14 wells; presented at a national student science symposium.",
        mentor: "Dr. Arvind Subramanian, PhD (Hydrology)",
        year: "2025",
        tags: ["Water", "Climate", "Data analysis"],
      },
    ],
  },
  {
    slug: "kabir-singh",
    name: "Kabir Singh",
    email: "kabir.singh@example.com",
    school: "The Doon School",
    grade: "Grade 11",
    location: "Dehradun, India",
    headline: "Student economist studying micro-finance and women-led small businesses",
    bio: "Kabir is curious about how access to credit changes livelihoods. He interviewed 60 women entrepreneurs in Uttarakhand and analysed repayment and income data.",
    subjects: ["Economics", "Humanities & Social Science"],
    skills: ["Field interviews", "Excel", "Econometrics", "Stata", "Policy writing"],
    links: [],
    hide: { showSchool: false },
    projects: [
      {
        kind: "RESEARCH",
        title: "Micro-loans and income stability for women-led businesses in Uttarakhand",
        summary: "Mixed-methods study of 60 borrowers; found group-lending members reported 22% steadier monthly income.",
        year: "2026",
        tags: ["Development economics", "Gender", "Finance"],
      },
    ],
  },
  {
    slug: "isha-patel",
    name: "Isha Patel",
    email: "isha.patel@example.com",
    school: "Ahmedabad International School",
    grade: "Grade 9",
    location: "Ahmedabad, India",
    headline: "Grade 9 coder building a Gujarati-language maths tutor chatbot",
    bio: "Isha codes tools that make learning more accessible. Her chatbot explains maths concepts in Gujarati for younger students.",
    subjects: ["Computer Science & AI", "Mathematics"],
    skills: ["JavaScript", "React", "Prompt engineering", "Figma"],
    links: [{ label: "GitHub", url: "https://github.com/example-isha" }],
    projects: [
      {
        kind: "PROJECT",
        title: "GanitMitra — Gujarati maths chatbot",
        summary: "A web chatbot that explains fractions and algebra step by step in Gujarati; used by 120 students at a local NGO.",
        role: "Creator",
        year: "2026",
        url: "https://example.com/ganitmitra",
        tags: ["EdTech", "NLP", "Accessibility"],
      },
    ],
  },
  {
    slug: "aditya-rao",
    name: "Aditya Rao",
    email: "aditya.rao@example.com",
    school: "Kendriya Vidyalaya, Hebbal",
    grade: "Grade 12",
    location: "Bengaluru, India",
    headline: "Exploring quantum computing through simulations of simple quantum algorithms",
    bio: "Aditya is fascinated by physics and computation. He has implemented Grover's and Deutsch–Jozsa algorithms in Qiskit and wrote an explainer series for his peers.",
    subjects: ["Physics", "Computer Science & AI", "Mathematics"],
    skills: ["Python", "Qiskit", "Linear algebra", "LaTeX"],
    links: [{ label: "Blog", url: "https://example.com/aditya-quantum" }],
    projects: [
      {
        kind: "RESEARCH",
        title: "Noise effects on Grover's search in small simulated quantum circuits",
        summary: "Measured how depolarising noise degrades success probability for 3–5 qubit Grover circuits in Qiskit Aer.",
        year: "2026",
        tags: ["Quantum computing", "Simulation"],
      },
      {
        kind: "PROJECT",
        title: "Qubits for Teens — explainer series",
        summary: "Six illustrated posts introducing qubits, superposition and entanglement; read by 3,000+ students.",
        role: "Author",
        year: "2025",
        tags: ["Science communication"],
      },
    ],
  },
  {
    slug: "sana-fernandes",
    name: "Sana Fernandes",
    email: "sana.f@example.com",
    school: "Sharada Mandir School",
    grade: "Grade 11",
    location: "Goa, India",
    headline: "Studying microplastic pollution on Goa's beaches and its impact on marine life",
    bio: "Sana surveys microplastics along the Goan coast. She developed a low-cost sampling method using kitchen sieves and density separation.",
    subjects: ["Environment & Climate", "Chemistry", "Biology"],
    skills: ["Field sampling", "Microscopy", "Density separation", "Data analysis"],
    links: [],
    hide: { showGrade: false },
    projects: [
      {
        kind: "RESEARCH",
        title: "Seasonal microplastic density across five Goan beaches",
        summary: "Collected 150 samples over two seasons; post-monsoon densities were 3× higher near river mouths.",
        year: "2026",
        tags: ["Microplastics", "Marine biology", "Pollution"],
      },
    ],
  },
  {
    slug: "vivaan-gupta",
    name: "Vivaan Gupta",
    email: "vivaan.gupta@example.com",
    school: "Vasant Valley School",
    grade: "Grade 10",
    location: "New Delhi, India",
    headline: "Neuroscience enthusiast testing how music tempo affects short-term memory",
    bio: "Vivaan runs small behavioural experiments with classmates. His study compared recall scores while listening to slow vs fast music.",
    subjects: ["Psychology & Neuroscience"],
    skills: ["Experiment design", "Statistics", "Google Sheets", "Public speaking"],
    links: [],
    projects: [
      {
        kind: "RESEARCH",
        title: "Music tempo and short-term memory recall in teenagers",
        summary: "Within-subjects study with 48 participants; slow-tempo music showed a small, non-significant recall advantage.",
        year: "2026",
        tags: ["Cognitive science", "Memory"],
      },
    ],
  },
];

async function embed(ai: GoogleGenAI | null, text: string) {
  if (!ai) return null;
  const res = await ai.models.embedContent({
    model: process.env.GEMINI_EMBED_MODEL || "gemini-embedding-001",
    contents: text,
    config: { taskType: "RETRIEVAL_DOCUMENT", outputDimensionality: 768 },
  });
  const v = res.embeddings?.[0]?.values;
  if (!v) return null;
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
}

async function main() {
  const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;
  const seedPw = await bcrypt.hash(process.env.SEED_PASSWORD || "seed-student-not-for-login", 10);

  for (const [i, s] of STUDENTS.entries()) {
    const user = await db.user.upsert({
      where: { email: s.email },
      update: { name: s.name },
      create: { email: s.email, name: s.name, passwordHash: seedPw },
    });
    const publishedAt = new Date(Date.now() - (i + 1) * 36e5 * 20);
    const data = {
      name: s.name,
      school: s.school,
      grade: s.grade,
      location: s.location,
      headline: s.headline,
      bio: s.bio,
      subjects: s.subjects,
      skills: s.skills,
      links: s.links,
      contactEmail: s.email,
      isPublic: true,
      consentAt: publishedAt,
      status: "PUBLISHED" as const,
      publishedAt,
      isFeatured: Boolean(s.featured),
      programme: s.featured ?? null,
      showSchool: s.hide?.showSchool ?? true,
      showGrade: s.hide?.showGrade ?? true,
      showLocation: s.hide?.showLocation ?? true,
      showEmail: false,
    };
    const profile = await db.profile.upsert({
      where: { userId: user.id },
      update: { ...data, slug: s.slug },
      create: { ...data, slug: s.slug, userId: user.id },
    });
    await db.project.deleteMany({ where: { profileId: profile.id } });
    await db.project.createMany({
      data: s.projects.map((p, order) => ({ ...p, profileId: profile.id, order })),
    });
    const text = [
      `${s.name}. ${s.headline}`,
      s.bio,
      `Subjects: ${s.subjects.join(", ")}`,
      `Skills: ${s.skills.join(", ")}`,
      ...s.projects.map((p) => `${p.kind === "RESEARCH" ? "Research" : "Project"}: ${p.title} — ${p.summary} ${p.tags.join(", ")}`),
    ].join("\n");
    try {
      const v = await embed(ai, text);
      if (v) await db.$executeRaw`UPDATE "Profile" SET embedding = ${`[${v.join(",")}]`}::vector WHERE id = ${profile.id}`;
    } catch (e) {
      console.warn(`  ! embedding failed for ${s.name}:`, (e as Error).message);
    }
    console.log(`✓ ${s.name}${s.featured ? " (featured)" : ""}`);
  }

  const demoEmail = process.env.DEMO_EMAIL || "demo@buildemics.test";
  const demoPassword = process.env.DEMO_PASSWORD || "buildemics-demo";
  await db.user.upsert({
    where: { email: demoEmail },
    update: { passwordHash: await bcrypt.hash(demoPassword, 10) },
    create: { email: demoEmail, name: "Demo Student", passwordHash: await bcrypt.hash(demoPassword, 10) },
  });
  console.log(`✓ demo login: ${demoEmail} / ${demoPassword}`);

  const adminEmail = process.env.ADMIN_EMAIL || "admin@buildemics.test";
  const adminPassword = process.env.ADMIN_PASSWORD || "buildemics-admin";
  await db.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN", passwordHash: await bcrypt.hash(adminPassword, 10) },
    create: { email: adminEmail, name: "Buildemics Admin", role: "ADMIN", passwordHash: await bcrypt.hash(adminPassword, 10) },
  });
  console.log(`✓ admin login: ${adminEmail} / ${adminPassword}`);
  if (!ai) console.log("(GEMINI_API_KEY not set — skipped embeddings; run again with a key for semantic search)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
