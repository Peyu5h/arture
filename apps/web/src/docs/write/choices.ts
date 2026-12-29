import { TONES } from "@arture/ai-client/write";
import {
  AlignLeft,
  Languages,
  ListTree,
  type LucideIcon,
  Maximize2,
  MessageSquareText,
  Minimize2,
  PenLine,
  SmilePlus,
  SpellCheck,
  StepForward,
  TextQuote,
} from "lucide-react";
import type { Wish } from "./ask";

export type Mode = "change" | "new";
export type List = "tone" | "translate";
export type Choice = {
  id: string;
  label: string;
  Icon?: LucideIcon;
  // what it asks for, or the list it opens
  does: Wish | List;
};

// what is known about the page when the panel opens
export type Facts = { mode: Mode; title: string; before: boolean; long: boolean };

const CHANGES: Choice[] = [
  { id: "improve", label: "Improve the writing", Icon: PenLine, does: { task: "improve" } },
  { id: "fix", label: "Fix spelling and grammar", Icon: SpellCheck, does: { task: "fix" } },
  { id: "shorter", label: "Make it shorter", Icon: Minimize2, does: { task: "shorter" } },
  { id: "longer", label: "Make it longer", Icon: Maximize2, does: { task: "longer" } },
  { id: "tone", label: "Change the tone", Icon: SmilePlus, does: "tone" },
  { id: "translate", label: "Translate", Icon: Languages, does: "translate" },
  { id: "summarise", label: "Summarise below", Icon: TextQuote, does: { task: "summarise" } },
];

const TONE_NAMES = {
  friendly: "Friendly",
  confident: "Confident",
  formal: "Formal",
  plain: "Plain and simple",
} as const;
const LANGUAGES = [
  "English",
  "Hindi",
  "Spanish",
  "French",
  "German",
  "Portuguese",
  "Arabic",
  "Japanese",
  "Chinese",
];

const into = (language: string): Choice => ({
  id: `into-${language}`,
  label: language,
  does: { task: "translate", language },
});

// words typed so far narrow the list, and whatever is typed can be asked for as it is
export function choices(facts: Facts, list: List | null, typed: string): Choice[] {
  const said = typed.trim();
  const has = (c: Choice) => c.label.toLowerCase().includes(said.toLowerCase());
  if (list === "tone")
    return TONES.map((tone) => ({
      id: tone,
      label: TONE_NAMES[tone],
      does: { task: "tone" as const, tone },
    })).filter(has);
  if (list === "translate") {
    const found = LANGUAGES.map(into).filter(has);
    return found.length || !said ? found : [into(said.slice(0, 40))];
  }
  if (facts.mode === "change") {
    if (!said) return CHANGES;
    const ask: Choice = {
      id: "ask",
      label: said,
      Icon: MessageSquareText,
      does: { task: "change", instruction: said },
    };
    return [...(said.length < 12 ? CHANGES.filter(has) : []), ask];
  }
  const about = said || facts.title;
  const whole: Choice[] = about
    ? [
        {
          id: "draft",
          label: "Draft the whole page",
          Icon: AlignLeft,
          does: { task: "draft", instruction: about },
        },
        {
          id: "outline",
          label: "Outline the page",
          Icon: ListTree,
          does: { task: "outline", instruction: about },
        },
      ]
    : [];
  const write: Choice = {
    id: "write",
    label: "Write it here",
    Icon: PenLine,
    does: { task: "write", instruction: said },
  };
  if (said) return facts.before ? [write, ...whole] : [...whole, write];
  return [
    ...(facts.before
      ? [
          {
            id: "continue",
            label: "Continue writing",
            Icon: StepForward,
            does: { task: "continue" as const },
          },
        ]
      : []),
    ...(facts.long
      ? [
          {
            id: "summarise",
            label: "Summarise the page",
            Icon: TextQuote,
            does: { task: "summarise" as const },
          },
        ]
      : []),
    ...(facts.before ? [] : whole),
  ];
}
