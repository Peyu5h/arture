import type { Entry } from "@arture/resume";

type Key = "title" | "place" | "where" | "link" | "text";
type Words = Partial<Record<Key, [label: string, hint?: string]>> & {
  one: string;
  dates?: "span" | "one";
  points?: false;
};
// what the lines of an entry are called in each part, and which of them it has
const JOB: Words = {
  one: "job",
  title: ["What you were", "Team lead"],
  place: ["Employer", "Northfield Hospital"],
  where: ["Place"],
};
const WORDS: Record<string, Words> = {
  work: JOB,
  volunteering: { ...JOB, one: "role", place: ["Where you helped"] },
  projects: {
    one: "project",
    title: ["Name"],
    place: ["For whom"],
    link: ["Address", "example.com/project"],
  },
  education: {
    one: "school",
    title: ["Degree or course", "BSc Economics"],
    place: ["School"],
    where: ["Place"],
  },
  certificates: {
    one: "certificate",
    title: ["Name"],
    place: ["From whom"],
    dates: "one",
    points: false,
  },
  awards: { one: "award", title: ["Name"], place: ["From whom"], dates: "one" },
  publications: {
    one: "publication",
    title: ["Title"],
    place: ["Where it came out, and with whom"],
    link: ["Address"],
    dates: "one",
    points: false,
  },
};
const OTHER: Words = { one: "entry", title: ["Title"], place: ["Where"], link: ["Address"] };
export const wordsOf = (kind: string): Words => WORDS[kind] ?? OTHER;
export const entryName = (e: Entry, one: string) => e.title || e.place || `New ${one}`;
