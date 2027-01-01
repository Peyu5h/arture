import { Crosshair, ListChecks, PenLine, Scissors, TextCursorInput } from "lucide-react";
import { useMemo } from "react";
import { AskFile, type Idea } from "@/components/ask/file";
import { stepsOf } from "@/components/ask/history";
import { labelled } from "@/components/ask/words";
import { runNamed } from "@/lib/command";
import { beginSample } from "../bring";
import { COMMANDS } from "../commands";
import { entryName } from "../form/kinds";
import type { ResumeSession } from "../session";
import { useSession } from "../use-session";
import { perform } from "./perform";
import { told } from "./told";

const WORDS = labelled({
  thing: "resume",
  writes: ["edit_resume"],
  tools: {
    edit_resume: ["Writing on the resume", "Changed the resume"],
    check_resume: ["Looking it over", "Looked it over"],
  },
});
const NEW: Idea[] = [
  {
    title: "Write it with me",
    note: "A few questions, then a first version",
    Icon: PenLine,
    prompt: "Write my resume with me. Ask what you need to know first",
  },
  {
    title: "From my notes",
    note: "Paste jobs and dates as they come",
    Icon: TextCursorInput,
    prompt: "Make my resume from these notes: ",
  },
];
const TIGHTEN = "Tighten my points: what I did first, then what came of it. Keep every fact";
const FIT = "Fit my resume to the job I pasted, with what is true of me, and say what is missing";
const CHANGE: Idea[] = [
  { title: "Tighten the points", note: "Same facts, fewer words", Icon: Scissors, prompt: TIGHTEN },
  {
    title: "Fit it to a job",
    note: "Paste the job under Check first",
    Icon: Crosshair,
    prompt: FIT,
  },
  {
    title: "Review it",
    note: "The three things that matter most",
    Icon: ListChecks,
    prompt: "Review my resume and tell me the three things that matter most",
  },
];

export default function AskPanel({
  s,
  focus,
  onClose,
}: {
  s: ResumeSession;
  focus: number;
  onClose: () => void;
}) {
  useSession(s);
  const steps = useMemo(() => stepsOf(s.cv.history), [s]);
  const { empty } = s.cv;
  const { spot } = s;
  const section = s.cv.value.sections.find((x) => x.id === spot?.section);
  const entry = section?.entries.find((e) => e.id === spot?.item);
  const chosen = entry ? entryName(entry, "entry") : section?.title;
  return (
    <AskFile
      focus={focus}
      onClose={onClose}
      work={{
        id: s.id,
        kind: "resume",
        what: "resume",
        words: WORDS,
        working: "Writing on the resume",
        steps,
        told: () =>
          told(s.cv.value, s.laid?.pages.length ?? 1, s.cv.job) +
          (spot && chosen ? `\nopen in the form: [${spot.item ?? spot.section}]` : ""),
        perform: (tool, input, said) => perform(s, tool, input, said),
        act: (q) => runNamed(s, COMMANDS, q, () => "nothing is chosen here; use edit_resume"),
        fill: (slug) => beginSample(s, slug),
        greeting: empty ? "What work do you do?" : "What should we change?",
        sub: empty
          ? "Tell me your jobs as they come to mind. I write only what you tell me."
          : "I change how it is said, and never add what you did not tell me.",
        starters: empty ? NEW : CHANGE,
        ideas: () => [
          { label: "Tighten the points", prompt: TIGHTEN },
          { label: "Fit it to the job", prompt: FIT },
          {
            label: "Make it one page",
            prompt: "Make it fit one page, the oldest and vaguest first",
          },
        ],
        placeholder: "Describe a change, or paste a job",
        chip: {
          icon: <PenLine size={13} strokeWidth={1.5} className="shrink-0" />,
          label: chosen || "Whole resume",
          title: chosen ? `Arture works on ${chosen}` : "Arture works on the whole resume",
          onClear: chosen ? () => s.set("spot", null) : undefined,
        },
      }}
    />
  );
}
