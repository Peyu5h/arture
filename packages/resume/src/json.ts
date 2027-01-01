import { z } from "zod";
import {
  type Entry,
  Group,
  LOOK,
  newEntry,
  newId,
  newSection,
  Person,
  Resume,
  type Section,
} from "./model";

// the open format other builders read and write, https://jsonresume.org/schema
const s = z.string().catch("").default("");
const many = <T extends z.ZodType>(item: T) => z.array(item).catch([]).default([]);
const Open = z.object({
  basics: z
    .object({
      name: s,
      label: s,
      email: s,
      phone: s,
      url: s,
      summary: s,
      location: z.object({ city: s, region: s, address: s }).partial().catch({}).default({}),
      profiles: many(z.object({ url: s, username: s, network: s })),
    })
    .partial(),
  work: many(
    z.object({
      name: s,
      company: s,
      position: s,
      location: s,
      url: s,
      startDate: s,
      endDate: s,
      summary: s,
      highlights: many(s),
    }),
  ),
  volunteer: many(
    z.object({
      organization: s,
      position: s,
      url: s,
      startDate: s,
      endDate: s,
      summary: s,
      highlights: many(s),
    }),
  ),
  education: many(
    z.object({
      institution: s,
      area: s,
      studyType: s,
      url: s,
      startDate: s,
      endDate: s,
      score: s,
      courses: many(s),
    }),
  ),
  awards: many(z.object({ title: s, date: s, awarder: s, summary: s })),
  certificates: many(z.object({ name: s, date: s, issuer: s, url: s })),
  publications: many(z.object({ name: s, publisher: s, releaseDate: s, url: s, summary: s })),
  skills: many(z.object({ name: s, level: s, keywords: many(s) })),
  languages: many(z.object({ language: s, fluency: s })),
  interests: many(z.object({ name: s, keywords: many(s) })),
  projects: many(
    z.object({ name: s, description: s, url: s, startDate: s, endDate: s, highlights: many(s) }),
  ),
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateIn = (d: string) => {
  const [, year, month] = /^(\d{4})(?:-(\d\d))?/.exec(d) ?? [];
  return year ? [MONTHS[Number(month) - 1], year].filter(Boolean).join(" ") : d;
};
const dateOut = (d: string) => {
  const year = /\d{4}/.exec(d)?.[0];
  const month = MONTHS.findIndex((m) => d.startsWith(m)) + 1;
  return year ? (month ? `${year}-${String(month).padStart(2, "0")}` : year) : undefined;
};
const span = (e: { startDate: string; endDate: string }, open = false) => ({
  from: dateIn(e.startDate),
  to: e.endDate ? dateIn(e.endDate) : open && e.startDate ? "Present" : "",
});

// a file of ours, or one in the open format. null for anything else
export function fromJson(input: unknown): Resume | null {
  const own = Resume.safeParse(input);
  if (own.success) return own.data;
  const open = Open.safeParse(input);
  if (!open.success || !z.object({ basics: z.object({}) }).safeParse(input).success) return null;
  const { basics: b, ...r } = open.data;
  const entries = (kind: string, list: Partial<Entry>[]): Section[] =>
    list.length ? [newSection(kind, { entries: list.map(newEntry) })] : [];
  const groups = (kind: string, list: [label: string, items: string][]): Section[] =>
    list.length
      ? [
          newSection(kind, {
            groups: list.map(([label, items]) => Group.parse({ id: newId(), label, items })),
          }),
        ]
      : [];
  const named = (label: string, items: string): [string, string] =>
    items ? [label, items] : ["", label];
  return {
    look: LOOK,
    person: Person.parse({
      name: b.name,
      headline: b.label,
      email: b.email,
      phone: b.phone,
      site: b.url,
      profile: b.profiles?.[0]?.url,
      place: [b.location?.city, b.location?.region].filter(Boolean).join(", "),
    }),
    sections: [
      ...(b.summary ? [newSection("summary", { text: b.summary })] : []),
      ...entries(
        "work",
        r.work.map((w) => ({
          title: w.position,
          place: w.name || w.company,
          where: w.location,
          link: w.url,
          text: w.summary,
          points: w.highlights,
          ...span(w, true),
        })),
      ),
      ...entries(
        "projects",
        r.projects.map((p) => ({
          title: p.name,
          link: p.url,
          text: p.description,
          points: p.highlights,
          ...span(p),
        })),
      ),
      ...entries(
        "education",
        r.education.map((e) => ({
          title: [e.studyType, e.area].filter(Boolean).join(" "),
          place: e.institution,
          link: e.url,
          points: [e.score, ...e.courses].filter(Boolean),
          ...span(e),
        })),
      ),
      ...groups(
        "skills",
        r.skills.map((k) => named(k.name, k.keywords.join(", "))),
      ),
      ...groups(
        "languages",
        r.languages.map((l) => named(l.language, l.fluency)),
      ),
      ...entries(
        "certificates",
        r.certificates.map((c) => ({
          title: c.name,
          place: c.issuer,
          from: dateIn(c.date),
          link: c.url,
        })),
      ),
      ...entries(
        "awards",
        r.awards.map((a) => ({
          title: a.title,
          place: a.awarder,
          from: dateIn(a.date),
          text: a.summary,
        })),
      ),
      ...entries(
        "volunteering",
        r.volunteer.map((v) => ({
          title: v.position,
          place: v.organization,
          link: v.url,
          text: v.summary,
          points: v.highlights,
          ...span(v, true),
        })),
      ),
      ...entries(
        "publications",
        r.publications.map((p) => ({
          title: p.name,
          place: p.publisher,
          from: dateIn(p.releaseDate),
          link: p.url,
          text: p.summary,
        })),
      ),
      ...(r.interests.length
        ? [newSection("interests", { text: r.interests.map((i) => i.name).join(", ") })]
        : []),
    ],
  };
}

export function toJson({ person: p, sections }: Resume) {
  const of = (kind: string) => sections.filter((x) => x.kind === kind && !x.hidden);
  const entries = (kind: string) => of(kind).flatMap((x) => x.entries.filter((e) => !e.hidden));
  const groups = (kind: string) => of(kind).flatMap((x) => x.groups);
  const split = (t: string) => t.split(/,\s*/).filter(Boolean);
  const when = (e: Entry) => ({
    startDate: dateOut(e.from),
    ...(!/present/i.test(e.to) && { endDate: dateOut(e.to) }),
  });
  const job = (e: Entry) => ({
    position: e.title,
    url: e.link || undefined,
    summary: e.text || undefined,
    highlights: e.points,
    ...when(e),
  });
  return {
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: {
      name: p.name,
      label: p.headline,
      email: p.email,
      phone: p.phone,
      url: p.site || undefined,
      summary:
        of("summary")
          .map((x) => x.text)
          .join("\n") || undefined,
      location: p.place ? { city: p.place } : undefined,
      profiles: p.profile ? [{ url: p.profile }] : [],
    },
    work: entries("work").map((e) => ({
      name: e.place,
      location: e.where || undefined,
      ...job(e),
    })),
    volunteer: entries("volunteering").map((e) => ({ organization: e.place, ...job(e) })),
    education: entries("education").map((e) => ({
      institution: e.place,
      studyType: e.title,
      courses: e.points,
      ...when(e),
    })),
    projects: entries("projects").map((e) => ({
      name: e.title,
      url: e.link || undefined,
      description: e.text || undefined,
      highlights: e.points,
      ...when(e),
    })),
    awards: entries("awards").map((e) => ({
      title: e.title,
      awarder: e.place,
      date: dateOut(e.from),
    })),
    certificates: entries("certificates").map((e) => ({
      name: e.title,
      issuer: e.place,
      date: dateOut(e.from),
    })),
    publications: entries("publications").map((e) => ({
      name: e.title,
      publisher: e.place,
      releaseDate: dateOut(e.from),
    })),
    skills: groups("skills").map((g) => ({
      name: g.label || g.items,
      keywords: g.label ? split(g.items) : [],
    })),
    languages: groups("languages").map((g) =>
      g.label ? { language: g.label, fluency: g.items } : { language: g.items },
    ),
    interests: of("interests").map((x) => ({ name: x.text })),
  };
}
