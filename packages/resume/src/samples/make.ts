import {
  type DesignId,
  type EntryInput,
  LOOK,
  newEntry,
  newSection,
  Person,
  type Resume,
  type SectionInput,
} from "../model";

// samples are written short: a job is its title, place, dates and points
type Job = [title: string, place: string, when: string, ...points: string[]];
export const job = ([title, place, when, ...points]: Job, more: EntryInput = {}) => {
  const [at = "", where = ""] = place.split(" | ");
  const [from = "", to = ""] = when.split(" to ");
  return newEntry({ title, place: at, where, from, to, points, ...more });
};
export const summary = (text: string) => newSection("summary", { text });
export const jobs = (kind: string, list: Job[], more: SectionInput = {}) =>
  newSection(kind, { entries: list.map((j) => job(j)), ...more });
export const lists = (kind: string, all: Record<string, string>, more: SectionInput = {}) =>
  newSection(kind, {
    groups: Object.entries(all).map(([label, items], i) => ({ id: `${kind}${i}`, label, items })),
    ...more,
  });
export const plain = (kind: string, items: string) => lists(kind, { "": items });

export type Sample = {
  slug: string;
  title: string;
  // what somebody looking for it might say
  hint: string;
  tags: string[];
  resume: Resume;
};
export const sample = (
  [slug, title, hint]: [string, string, string],
  design: DesignId | [DesignId, color: string],
  tags: string,
  person: Partial<Person>,
  sections: Resume["sections"],
): Sample => ({
  slug,
  title,
  hint,
  tags: tags.split(", "),
  resume: {
    person: Person.parse(person),
    sections,
    look: {
      ...LOOK,
      ...(typeof design === "string" ? { design } : { design: design[0], color: design[1] }),
      onePage: design !== "academic",
    },
  },
});
