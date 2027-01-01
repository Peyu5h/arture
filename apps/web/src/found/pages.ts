import { type Kind, STARTERS, type Starter } from "@arture/templates/starters";

// the public pages of templates: one address for a kind, one for each file in it
export const SHELVES: { kind: Kind; path: string; title: string; note: string }[] = [
  {
    kind: "resume",
    path: "resumes",
    title: "Resumes",
    note: "Ten designs, filled in for the job. Each one goes out as PDF or Word.",
  },
  {
    kind: "doc",
    path: "documents",
    title: "Documents",
    note: "Letters, plans, notes and reports that are already written, so you only change them.",
  },
];

const slug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const named = ({ kind, title }: Starter) =>
  `${title}${kind === "resume" && !/resume|cv/i.test(title) ? " resume" : ""} template`;

export type Found = { s: Starter; shelf: (typeof SHELVES)[number]; href: string; name: string };
export const FOUND: readonly Found[] = SHELVES.flatMap((shelf) =>
  STARTERS.filter((s) => s.kind === shelf.kind).map((s) => ({
    s,
    shelf,
    href: `/templates/${shelf.path}/${slug(s.title)}`,
    name: named(s),
  })),
);
export const at = (shelf: string, name: string) =>
  FOUND.find((f) => f.href === `/templates/${shelf}/${name}`);

// others from the same group first
export const beside = ({ s }: Found, n = 4) =>
  FOUND.filter((f) => f.s.kind === s.kind && f.s.id !== s.id)
    .sort((a, b) => Number(b.s.group === s.group) - Number(a.s.group === s.group))
    .slice(0, n);
