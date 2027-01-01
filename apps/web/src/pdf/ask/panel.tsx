import { EyeOff, FileText, Highlighter, ListChecks, PenLine, TextQuote } from "lucide-react";
import { useMemo } from "react";
import { AskFile, type Idea } from "@/components/ask/file";
import { stepsOf } from "@/components/ask/history";
import { runNamed } from "@/lib/command";
import { beginReady } from "../bring";
import { COMMANDS } from "../commands";
import type { PdfSession } from "../session";
import { useSession } from "../use-session";
import { perform } from "./perform";
import { numberOf } from "./read";
import { told } from "./told";
import { PDF } from "./words";

const STARTERS: Idea[] = [
  {
    title: "Sum it up",
    note: "What matters most, with its page",
    Icon: ListChecks,
    prompt: "Sum up this file: what matters most, with the page it is on",
  },
  {
    title: "Mark dates and amounts",
    note: "Highlighted, on every page",
    Icon: Highlighter,
    prompt: "Highlight every deadline and every amount in this file",
  },
  {
    title: "Black out private details",
    note: "Gone from the file you save",
    Icon: EyeOff,
    prompt: "Black out names, addresses, phone numbers and account numbers",
  },
  {
    title: "Fill in the form",
    note: "You say what goes where",
    Icon: PenLine,
    prompt: "Help me fill in this form",
  },
];
const IDEAS = [
  { label: "Explain this page", prompt: "Explain this page in plain words" },
  { label: "Number the pages", prompt: "Put page numbers at the bottom" },
  { label: "What needs an answer?", prompt: "What in this file needs an answer from me?" },
];

export default function AskPanel({
  s,
  focus,
  onClose,
}: {
  s: PdfSession;
  focus: number;
  onClose: () => void;
}) {
  useSession(s);
  const steps = useMemo(() => stepsOf(s.engine.history.manager), [s]);
  const words = s.picked.length > 0;
  return (
    <AskFile
      focus={focus}
      onClose={onClose}
      work={{
        id: s.id,
        kind: "pdf",
        what: "PDF",
        words: PDF,
        working: "Working on the file",
        steps,
        told: () => told(s),
        perform: (tool, input) => perform(s, tool, input),
        fill: (what) => beginReady(s, what),
        // on pages by their numbers, such as 2 or 2-5, or on a thing by its id
        act: (q) =>
          runNamed(s, COMMANDS, q, (on) => {
            if (s.engine.store.get(on)) {
              s.engine.select([on]);
              return;
            }
            const [from = 0, to = from] = on.split("-").map(Number);
            const pages = s.pages.slice(from - 1, to);
            if (!from || !pages.length) return `there is no page or thing "${on}"`;
            s.choose(pages.map((p) => p.id));
          }),
        greeting: s.empty ? "Add a file first" : "What should I do with this file?",
        sub: s.empty
          ? "Then ask about it, or have it changed."
          : "Arture reads the pages your request needs. Nothing else of the file leaves this browser.",
        starters: s.empty ? [] : STARTERS,
        ideas: () => IDEAS,
        placeholder: words ? "Ask about the chosen words" : "Ask about the file, or change it",
        chip: {
          icon: words ? (
            <TextQuote size={13} strokeWidth={1.5} className="shrink-0" />
          ) : (
            <FileText size={13} strokeWidth={1.5} className="shrink-0" />
          ),
          label: words ? "Chosen words" : s.page ? `Page ${numberOf(s, s.page.id)}` : "No pages",
          title: words
            ? "Arture starts from the words you chose"
            : "Arture starts from the page on screen, and reads others when it needs them",
          onClear: words ? () => s.pick([]) : undefined,
        },
      }}
    />
  );
}
