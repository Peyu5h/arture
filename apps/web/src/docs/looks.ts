import { ensureFont } from "@/lib/font-catalogue";

type Face = { head: string; text: string; word: [head: string, text: string, color: string] };
type Kind = Face & { label: string };
// how a whole page is set: its letters here, the rest in looks.css. word gets letters most
// computers have, and the colour of the headings
export const LOOKS = {
  plain: { label: "Plain", head: "", text: "", word: ["Calibri", "Calibri", "1F1D1A"] },
  editorial: {
    label: "Editorial",
    head: "Fraunces",
    text: "Newsreader",
    word: ["Georgia", "Georgia", "1F1D1A"],
  },
  formal: {
    label: "Formal",
    head: "EB Garamond",
    text: "EB Garamond",
    word: ["Garamond", "Garamond", "1F1D1A"],
  },
  report: { label: "Report", head: "Archivo", text: "", word: ["Arial", "Arial", "1F4FA3"] },
  loud: {
    label: "Loud",
    head: "Bricolage Grotesque",
    text: "",
    word: ["Arial Black", "Arial", "1F1D1A"],
  },
  warm: {
    label: "Warm",
    head: "Instrument Serif",
    text: "DM Sans",
    word: ["Georgia", "Calibri", "9A3B1F"],
  },
  typed: {
    label: "Typed",
    head: "IBM Plex Mono",
    text: "IBM Plex Mono",
    word: ["Consolas", "Consolas", "1F1D1A"],
  },
} as const satisfies Record<string, Kind>;

export type Look = keyof typeof LOOKS;
export const LOOK_IDS = Object.keys(LOOKS) as Look[];
export const isLook = (v: unknown): v is Look => typeof v === "string" && Object.hasOwn(LOOKS, v);

export const loadLook = (look: Look) =>
  Promise.all([LOOKS[look].head, LOOKS[look].text].filter(Boolean).map(ensureFont));
