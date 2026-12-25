import type { Showcase } from "./format";

type Entry = Pick<Showcase, "id" | "title" | "note"> & {
  prompt: string;
  wide?: boolean;
  load: () => Promise<{ default: unknown }>;
};

// what the empty panel offers. the words are here so the designs load only when one is picked;
// a test keeps the two the same
export const SHOWCASES: Entry[] = [
  {
    id: "runner",
    title: "Shoe launch",
    note: "Poster",
    prompt:
      "A loud launch poster for our new running shoe, Loop. Less shoe, more go. Out 14 March.",
    load: () => import("@arture/templates/made/runner"),
  },
  {
    id: "deck",
    title: "Pitch deck",
    note: "5 slides",
    prompt:
      "A five slide pitch deck for Unsalted, a start-up that turns sea water into drinking water.",
    wide: true,
    load: () => import("@arture/templates/made/deck"),
  },
  {
    id: "festival",
    title: "Summer festival",
    note: "Poster",
    prompt:
      "Poster for Golden Hour, an open air music festival at sunset, 14 to 16 August at Saltmere Bay, from 4 pm until sundown",
    load: () => import("@arture/templates/made/festival"),
  },
  {
    id: "coffee",
    title: "Coffee at home",
    note: "Instagram carousel",
    prompt: "An Instagram carousel, four pages, on four steps to a better cup of coffee at home.",
    load: () => import("@arture/templates/made/coffee"),
  },
  {
    id: "wedding",
    title: "Wedding invitation",
    note: "Front and back",
    prompt:
      "Wedding invitation for Iris and Rowan, front and back, Saturday 19 June at half past two in the walled garden at Alder House",
    load: () => import("@arture/templates/made/wedding"),
  },
  {
    id: "magazine",
    title: "Magazine cover",
    note: "Cover",
    prompt:
      "Cover for Tare, an independent magazine about objects and how they are made. Issue 14, the balance issue. A sculptural still life, title behind it",
    load: () => import("@arture/templates/made/magazine"),
  },
];

const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
export const sameWords = (a: string, b: string) => plain(a) === plain(b);
