import type { Editor } from "@tiptap/core";
import { yUndoPluginKey } from "@tiptap/y-tiptap";
import {
  CalendarDays,
  FileText,
  ListTodo,
  MessageSquarePlus,
  NotebookPen,
  PenLine,
  Scissors,
} from "lucide-react";
import { useEffect, useMemo } from "react";
import type { Doc } from "yjs";
import { AskFile, type Idea } from "@/components/ask/file";
import { stepsOf } from "@/components/ask/history";
import { localDocs, UNTITLED_DOC } from "@/lib/local-docs";
import { useEditorValue } from "../ui/use-editor";
import { perform } from "./perform";
import { Places } from "./places";
import { told } from "./told";
import { DOC } from "./words";

const NEW: Idea[] = [
  {
    title: "Meeting notes",
    note: "Points, decisions, who does what",
    Icon: NotebookPen,
    prompt: "A page for meeting notes: points, decisions, and tasks with who does them",
  },
  {
    title: "Project brief",
    note: "Aim, scope, dates, risks",
    Icon: FileText,
    prompt: "A one page project brief: the aim, what is in and out, dates and risks",
  },
  {
    title: "Plan for a week",
    note: "A table of days, and a checklist",
    Icon: CalendarDays,
    prompt: "A plan for a week: a table with a row for each day, and a checklist under it",
  },
];
const CHANGE: Idea[] = [
  {
    title: "Review it",
    note: "Comments beside the text",
    Icon: MessageSquarePlus,
    prompt: "Review this page: leave comments where something is unclear, missing or wrong",
  },
  {
    title: "Make it shorter",
    note: "Keep every fact",
    Icon: Scissors,
    prompt: "Make this page clearly shorter and keep every fact",
  },
  {
    title: "Pull out the tasks",
    note: "As a checklist at the end",
    Icon: ListTodo,
    prompt: "Collect everything somebody has to do into a task list at the end",
  },
];
const IDEAS = [
  { label: "Review it", prompt: CHANGE[0]!.prompt },
  { label: "Check the spelling", prompt: "Correct spelling and grammar, and nothing else" },
  { label: "Make it shorter", prompt: CHANGE[1]!.prompt },
];

export default function AskPanel({
  id,
  editor,
  ydoc,
  focus,
  onClose,
}: {
  id: string;
  editor: Editor;
  ydoc: Doc;
  focus: number;
  onClose: () => void;
}) {
  const places = useMemo(() => new Places(editor), [editor]);
  useEffect(() => () => places.close(), [places]);
  const steps = useMemo(
    () => stepsOf(yUndoPluginKey.getState(editor.state)!.undoManager),
    [editor],
  );
  const { empty, words } = useEditorValue(editor, ({ state: { doc, selection: s } }) => ({
    empty: !doc.textContent.trim(),
    words: s.empty ? "" : doc.textBetween(s.from, s.to, " ").slice(0, 60),
  }));
  return (
    <AskFile
      focus={focus}
      onClose={onClose}
      work={{
        id,
        kind: "doc",
        what: "page",
        words: DOC,
        working: "Writing on the page",
        steps,
        told() {
          places.take();
          const { title = "" } = localDocs.get(id) ?? {};
          return told(editor, title === UNTITLED_DOC ? "" : title);
        },
        perform: (tool, input) => perform({ id, editor, ydoc, places }, tool, input),
        greeting: empty ? "What should this page say?" : "What should we change?",
        sub: empty
          ? "Say what it is for, and get a first version you can write on in."
          : "Ask for a change, a review, or an answer from the page.",
        starters: empty ? NEW : CHANGE,
        ideas: () => IDEAS,
        placeholder: words ? "Change the selected words" : "Describe a page or a change",
        chip: {
          icon: <PenLine size={13} strokeWidth={1.5} className="shrink-0" />,
          label: words || "Whole page",
          title: words ? "Arture works on the selected words" : "Arture works on the whole page",
          onClear: words
            ? () => editor.commands.setTextSelection(editor.state.selection.to)
            : undefined,
        },
      }}
    />
  );
}
