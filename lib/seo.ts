import { absoluteUrl, SITE_NAME } from "@/lib/site";
import type { PublicProfile } from "@/lib/visibility";

export const BUILDEMICS_ORG = {
  "@type": "Organization",
  "@id": "https://buildemics.com/#organization",
  name: "Buildemics",
  url: "https://buildemics.com",
  description: "Buildemics pairs school students with PhD mentors for real research projects.",
};

export const profileUrl = (slug: string) => absoluteUrl(`/students/${slug}`);

export function profileDescription(p: PublicProfile) {
  const parts = [
    p.headline,
    p.grade && p.school ? `${p.grade} at ${p.school}.` : p.school ? `Student at ${p.school}.` : p.grade ? `${p.grade} student.` : null,
    p.research.length ? `Research: ${p.research.map((r) => r.title).join("; ")}.` : null,
    p.skills.length ? `Skills: ${p.skills.slice(0, 6).join(", ")}.` : null,
  ];
  return parts.filter(Boolean).join(" ").slice(0, 300);
}

/** schema.org ProfilePage → Person. Built only from the privacy-filtered PublicProfile. */
export function personJsonLd(p: PublicProfile) {
  const url = profileUrl(p.slug);
  const works = [...p.research, ...p.projects].map((x) => ({
    "@type": x.kind === "RESEARCH" ? "ScholarlyArticle" : "CreativeWork",
    name: x.title,
    abstract: x.summary || undefined,
    ...(x.url ? { url: x.url } : {}),
    ...(x.year ? { dateCreated: x.year } : {}),
    ...(x.tags.length ? { keywords: x.tags.join(", ") } : {}),
    ...(x.mentor ? { contributor: { "@type": "Person", name: x.mentor, jobTitle: "Research mentor" } } : {}),
    author: { "@id": `${url}#person` },
  }));
  const person = {
    "@type": "Person",
    "@id": `${url}#person`,
    name: p.name,
    url,
    description: p.bio || p.headline || undefined,
    ...(p.headline ? { disambiguatingDescription: p.headline } : {}),
    ...(p.school ? { affiliation: { "@type": "EducationalOrganization", name: p.school } } : {}),
    ...(p.location ? { homeLocation: { "@type": "Place", name: p.location } } : {}),
    ...(p.email ? { email: `mailto:${p.email}` } : {}),
    knowsAbout: [...p.subjects, ...p.skills],
    ...(p.links.length ? { sameAs: p.links.map((l) => l.url) } : {}),
    image: `${url}/opengraph-image`,
    memberOf: { "@id": BUILDEMICS_ORG["@id"], "@type": "Organization", name: "Buildemics", url: BUILDEMICS_ORG.url },
    ...(p.isFeatured
      ? {
          award: `Buildemics Researcher${p.programme ? ` — ${p.programme}` : ""}`,
          hasCredential: {
            "@type": "EducationalOccupationalCredential",
            name: "Buildemics Researcher",
            credentialCategory: "certificate",
            recognizedBy: { "@id": BUILDEMICS_ORG["@id"] },
            ...(p.programme ? { description: `Completed the ${p.programme} research programme with a Buildemics PhD mentor.` } : {}),
          },
        }
      : {}),
    ...(works.length ? { subjectOf: works } : {}),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": url,
        url,
        name: `${p.name} — ${SITE_NAME}`,
        dateModified: p.updatedAt.toISOString(),
        ...(p.publishedAt ? { dateCreated: p.publishedAt.toISOString() } : {}),
        mainEntity: { "@id": `${url}#person` },
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
      },
      person,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Students", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: p.name, item: url },
        ],
      },
    ],
  };
}

export function directoryJsonLd(profiles: PublicProfile[]) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    publisher: BUILDEMICS_ORG,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: profiles.length,
      itemListElement: profiles.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: profileUrl(p.slug),
        name: p.name,
      })),
    },
  };
}

/** Safe for <script type="application/ld+json">: escapes `<` to prevent breaking out of the tag. */
export const jsonLdString = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
