import { z } from "zod";

const short = z.string().max(300);
const Id = z.string().min(1).max(40);

// one job, school, project or prize
export const Entry = z.object({
  id: Id,
  // what: a role, a degree, the name of a project
  title: short.default(""),
  // at whom or where
  place: short.default(""),
  where: short.default(""),
  from: short.default(""),
  to: short.default(""),
  link: z.string().max(2000).default(""),
  text: z.string().max(4000).default(""),
  points: z.array(z.string().max(1000)).max(40).default([]),
  // kept, but not on the page
  hidden: z.boolean().default(false),
});
export type Entry = z.output<typeof Entry>;
export type EntryInput = Partial<Entry>;

// skills and languages: a name and what belongs to it
export const Group = z.object({
  id: Id,
  label: short.default(""),
  items: z.string().max(2000).default(""),
});
export type Group = z.output<typeof Group>;

export const SHAPES = ["text", "entries", "groups"] as const;
export type Shape = (typeof SHAPES)[number];
export const Section = z.object({
  id: Id,
  kind: z.string().max(40),
  shape: z.enum(SHAPES),
  title: short,
  text: z.string().max(4000).default(""),
  entries: z.array(Entry).max(100).default([]),
  groups: z.array(Group).max(50).default([]),
  hidden: z.boolean().default(false),
});
export type Section = z.output<typeof Section>;
export type SectionInput = Partial<Section>;

export const DESIGNS = [
  "plain",
  "ledger",
  "margin",
  "headline",
  "editorial",
  "engineer",
  "band",
  "sidebar",
  "timeline",
  "academic",
] as const;
export type DesignId = (typeof DESIGNS)[number];

export const Look = z.object({
  design: z.enum(DESIGNS).catch("plain"),
  // none for the colour the design comes with
  color: z
    .string()
    .regex(/^#[\da-f]{6}$/i)
    .nullable()
    .catch(null),
  paper: z.enum(["a4", "letter"]).catch("a4"),
  size: z.number().min(0.85).max(1.2).catch(1),
  air: z.number().min(0.6).max(1.5).catch(1),
  // one page, filled: tighter where there is too much, wider where there is little
  onePage: z.boolean().catch(false),
});
export type Look = z.output<typeof Look>;
export const LOOK: Look = {
  design: "plain",
  color: null,
  paper: "a4",
  size: 1,
  air: 1,
  onePage: false,
};

// stands for the head of the page where parts are named by their ids
export const PERSON_PART = "person";
export const PERSON = ["name", "headline", "email", "phone", "place", "site", "profile"] as const;
export type PersonField = (typeof PERSON)[number];
export const Person = z.object({
  name: short.default(""),
  headline: short.default(""),
  email: short.default(""),
  phone: short.default(""),
  place: short.default(""),
  site: short.default(""),
  // a page on a network for work, or a code host
  profile: short.default(""),
});
export type Person = z.output<typeof Person>;

export const Resume = z.object({
  person: Person,
  sections: z.array(Section).max(40),
  look: Look.default(LOOK),
});
export type Resume = z.output<typeof Resume>;
export type ResumeInput = z.input<typeof Resume>;

export type Kind = { shape: Shape; title: string; hint: string };
// the parts people know, in the order most of them stand in
export const KINDS: Record<string, Kind> = {
  summary: { shape: "text", title: "Summary", hint: "Who you are in two or three sentences" },
  work: { shape: "entries", title: "Experience", hint: "Jobs, newest first" },
  projects: { shape: "entries", title: "Projects", hint: "Things you made, with a link" },
  education: { shape: "entries", title: "Education", hint: "Schools and degrees" },
  skills: { shape: "groups", title: "Skills", hint: "In groups, the strongest first" },
  languages: { shape: "groups", title: "Languages", hint: "And how well you speak them" },
  certificates: { shape: "entries", title: "Certificates", hint: "Licences and courses" },
  awards: { shape: "entries", title: "Awards", hint: "Prizes and scholarships" },
  volunteering: { shape: "entries", title: "Volunteering", hint: "Unpaid work counts" },
  publications: { shape: "entries", title: "Publications", hint: "Papers, talks, articles" },
  interests: { shape: "text", title: "Interests", hint: "Only if they say something about you" },
  custom: { shape: "entries", title: "More", hint: "Anything else, under a name you choose" },
};

export const newId = () => Math.random().toString(36).slice(2, 8).padEnd(6, "0");
export const newEntry = (from: Partial<Entry> = {}): Entry => Entry.parse({ id: newId(), ...from });
export const newSection = (kind: string, from: Partial<Section> = {}): Section => {
  const { shape, title } = KINDS[kind] ?? KINDS.custom!;
  return Section.parse({ id: newId(), kind, shape, title, ...from });
};

export const isEmptyEntry = (e: Entry) =>
  !e.title && !e.place && !e.text && !e.points.some((p) => p.trim());
// what is on the page: hidden and empty parts are not
export function shown(r: Resume): Section[] {
  return r.sections.flatMap((s) => {
    if (s.hidden) return [];
    const entries = s.entries.filter((e) => !e.hidden && !isEmptyEntry(e));
    const groups = s.groups.filter((g) => g.items.trim());
    const full =
      s.shape === "text" ? s.text.trim() : s.shape === "groups" ? groups.length : entries.length;
    return full ? [{ ...s, entries, groups }] : [];
  });
}
export const period = ({ from, to }: Pick<Entry, "from" | "to">) =>
  [from, to].filter(Boolean).join(" – ");
// an address as it is opened, and as it is read
export const webOf = (s: string) =>
  !s ? "" : /^[a-z]+:/i.test(s) ? (/^(https?|mailto|tel):/i.test(s) ? s : "") : `https://${s}`;
export const bareWeb = (s: string) => s.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

// how to reach the person, in the order forms ask for it
export function reach({ email, phone, place, site, profile }: Person) {
  const all: { text: string; link?: string }[] = [
    { text: place },
    { text: phone, link: `tel:${phone.replace(/[^\d+]/g, "")}` },
    { text: email, link: `mailto:${email}` },
    ...[site, profile].map((s) => ({ text: bareWeb(s), link: webOf(s) })),
  ];
  return all.filter((c) => c.text);
}
