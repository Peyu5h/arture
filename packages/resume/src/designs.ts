import type { FontId } from "./fonts";
import type { DesignId, Resume } from "./model";

export type Design = {
  name: string;
  note: string;
  color: string;
  // the name on top, titles of parts, strong words, all the rest, dates
  top: FontId;
  head: FontId;
  strong: FontId;
  body: FontId;
  quiet: FontId;
  // points
  size: number;
  lead: number;
  margin: [x: number, y: number];
  named: { size: number; caps?: true; track?: number };
  header: "left" | "centre" | "split" | "band" | "bar";
  title: "rule" | "across" | "caps" | "big" | "tab" | "side";
  // where dates stand, and what an entry begins with
  when: "right" | "gutter" | "under";
  first: "title" | "place";
  // room on the left for titles or dates, with a line along it
  gutter?: number;
  rail?: true;
  // a second column for the short parts. programs that read resumes may mix up its order
  side?: number;
  // name and number on every page after the first
  foot?: true;
};

const sans = {
  head: "inter-600",
  strong: "inter-600",
  body: "inter-400",
  quiet: "inter-400",
} as const;
export const DESIGN: Record<DesignId, Design> = {
  plain: {
    ...sans,
    name: "Plain",
    note: "The safest one for forms and scanners",
    color: "#1a1a1a",
    top: "inter-600",
    size: 10.2,
    lead: 1.48,
    margin: [54, 52],
    named: { size: 22, track: -0.4 },
    header: "left",
    title: "rule",
    when: "right",
    first: "title",
  },
  ledger: {
    name: "Ledger",
    note: "Law, finance, public service",
    color: "#1a1a1a",
    top: "garamond-400",
    head: "garamond-600",
    strong: "garamond-600",
    body: "garamond-400",
    quiet: "garamond-400",
    size: 11.8,
    lead: 1.3,
    margin: [60, 54],
    named: { size: 27, caps: true, track: 1.3 },
    header: "centre",
    title: "across",
    when: "right",
    first: "place",
  },
  margin: {
    name: "Margin",
    note: "Titles in the margin, lots of calm",
    color: "#1a1a1a",
    top: "geist-600",
    head: "geist-400",
    strong: "geist-600",
    body: "geist-400",
    quiet: "geist-400",
    size: 10.2,
    lead: 1.5,
    margin: [48, 56],
    named: { size: 30, track: -1.1 },
    header: "left",
    title: "side",
    when: "right",
    first: "title",
    gutter: 122,
  },
  headline: {
    ...sans,
    name: "Headline",
    note: "Marketing, sales, people who lead",
    color: "#d5391c",
    top: "archivo-800",
    head: "archivo-800",
    size: 10.2,
    lead: 1.46,
    margin: [50, 50],
    named: { size: 46, track: -2 },
    header: "bar",
    title: "big",
    when: "right",
    first: "title",
  },
  editorial: {
    name: "Editorial",
    note: "Writing, culture, hospitality",
    color: "#7a3b2e",
    top: "fraunces-400",
    head: "fraunces-italic-400",
    strong: "newsreader-600",
    body: "newsreader-400",
    quiet: "newsreader-400",
    size: 11.2,
    lead: 1.42,
    margin: [66, 60],
    named: { size: 38, track: -1.2 },
    header: "left",
    title: "big",
    when: "under",
    first: "title",
  },
  engineer: {
    ...sans,
    name: "Engineer",
    note: "Much on one page, dates in line",
    color: "#0b6b57",
    top: "inter-600",
    quiet: "plex-mono-400",
    size: 9.4,
    lead: 1.42,
    margin: [44, 40],
    named: { size: 20, track: -0.4 },
    header: "split",
    title: "across",
    when: "right",
    first: "place",
  },
  band: {
    name: "Band",
    note: "A strong top for any job",
    color: "#21456e",
    top: "manrope-700",
    head: "manrope-700",
    strong: "manrope-700",
    body: "manrope-400",
    quiet: "manrope-400",
    size: 10.2,
    lead: 1.48,
    margin: [52, 48],
    named: { size: 28, track: -0.8 },
    header: "band",
    title: "tab",
    when: "right",
    first: "title",
  },
  sidebar: {
    name: "Sidebar",
    note: "For people to read. Scanners may mix up the columns",
    color: "#2f5d50",
    top: "dm-sans-600",
    head: "dm-sans-600",
    strong: "dm-sans-600",
    body: "dm-sans-400",
    quiet: "dm-sans-400",
    size: 10,
    lead: 1.48,
    margin: [40, 46],
    named: { size: 28, track: -0.9 },
    header: "left",
    title: "caps",
    when: "under",
    first: "title",
    side: 168,
  },
  timeline: {
    name: "Timeline",
    note: "Years along a line, for a steady path",
    color: "#8a5a00",
    top: "work-sans-600",
    head: "work-sans-600",
    strong: "work-sans-600",
    body: "work-sans-400",
    quiet: "work-sans-400",
    size: 10.2,
    lead: 1.48,
    margin: [50, 50],
    named: { size: 26, track: -0.8 },
    header: "left",
    title: "big",
    when: "gutter",
    first: "title",
    gutter: 96,
    rail: true,
  },
  academic: {
    name: "Academic",
    note: "Long ones, with page numbers",
    color: "#1a1a1a",
    top: "lora-400",
    head: "lora-600",
    strong: "lora-600",
    body: "lora-400",
    quiet: "lora-400",
    size: 10.2,
    lead: 1.5,
    margin: [64, 60],
    named: { size: 23 },
    header: "left",
    title: "across",
    when: "gutter",
    first: "title",
    gutter: 80,
    foot: true,
  },
};

export const SWATCHES = [
  "#1a1a1a",
  "#21456e",
  "#0b6b57",
  "#2f5d50",
  "#5b3a8c",
  "#8a2846",
  "#1f4fd8",
  "#d5391c",
  "#8a5a00",
] as const;
export const PAPER = { a4: [595.28, 841.89], letter: [612, 792] } as const;
export const colorOf = ({ look }: Pick<Resume, "look">) => look.color ?? DESIGN[look.design].color;
export const fontsOf = (design: DesignId): FontId[] => {
  const { top, head, strong, body, quiet } = DESIGN[design];
  return [...new Set([top, head, strong, body, quiet])];
};
