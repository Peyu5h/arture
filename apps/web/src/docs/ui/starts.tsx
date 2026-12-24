import type { Editor } from "@tiptap/core";
import type { ReactNode } from "react";
import { localDocs, UNTITLED_DOC } from "@/lib/local-docs";
import { replaceAll } from "../edit/replace";
import type { StartId } from "../starts";
import { useEditorValue } from "./use-editor";

const line = (y: number, w: number, x = 8) => (
  <rect key={`${x}-${y}`} x={x} y={y} width={w} height={2} rx={0.5} opacity={0.35} />
);
const head = (y: number, w: number) => <rect key={y} x={8} y={y} width={w} height={3} rx={0.5} />;

// each page drawn small, with the shapes that are really on it
const ART: Record<"blank" | StartId, ReactNode> = {
  blank: head(10, 18),
  meeting: (
    <>
      {head(8, 26)}
      {line(15, 30)}
      <rect x={8} y={20} width={32} height={7} rx={0.5} opacity={0.14} />
      {[31, 36, 41].map((y) => (
        <g key={y}>
          <rect
            x={8}
            y={y - 1}
            width={3}
            height={3}
            fill="none"
            stroke="currentColor"
            strokeWidth={0.6}
          />
          {line(y - 0.5, y === 36 ? 18 : 24, 14)}
        </g>
      ))}
    </>
  ),
  brief: (
    <>
      {head(8, 30)}
      {line(15, 32)}
      {line(19, 22)}
      <g fill="none" stroke="currentColor" strokeWidth={0.6} opacity={0.6}>
        <rect x={8} y={25} width={32} height={18} />
        <path d="M8 31h32M8 37h32M24 25v18" />
      </g>
    </>
  ),
};

const ROWS = [
  { id: "blank", label: "Blank page", note: "Just start writing" },
  { id: "meeting", label: "Meeting notes", note: "Topics, decisions and next steps" },
  { id: "brief", label: "Project brief", note: "Goal, scope, plan and open questions" },
] as const;

const blank = (e: Editor) => {
  const { doc } = e.state;
  return doc.childCount === 1 && doc.firstChild!.type.name === "paragraph" && !doc.textContent;
};

export function Starts({
  id,
  editor,
  onImport,
}: {
  id: string;
  editor: Editor;
  onImport: () => void;
}) {
  const empty = useEditorValue(editor, blank);
  const writing = useEditorValue(editor, (e) => e.isFocused);
  if (!empty || writing) return null;
  const start = async (what: "blank" | StartId) => {
    if (what !== "blank") {
      const { STARTS } = await import("../starts");
      const { title, blocks } = STARTS[what];
      replaceAll(editor, blocks);
      if ((localDocs.get(id)?.title ?? UNTITLED_DOC) === UNTITLED_DOC)
        localDocs.update(id, { title });
    }
    editor.commands.focus("start");
  };
  return (
    <section
      aria-label="Start from"
      data-chrome
      // over the empty page, so choosing one moves nothing
      className="absolute inset-x-0 top-13"
    >
      <ul className="border-border border-t">
        {ROWS.map((r) => (
          <li key={r.id} className="border-border border-b">
            <button
              type="button"
              onClick={() => void start(r.id)}
              className="group -mx-2 flex w-[calc(100%+1rem)] items-center gap-4 rounded-sm px-2 py-3 text-left transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
            >
              <svg
                viewBox="0 0 48 52"
                fill="currentColor"
                aria-hidden="true"
                className="h-13 w-12 shrink-0 rounded-[2px] border border-border-strong bg-surface-raised text-fg-muted group-hover:text-fg"
              >
                {ART[r.id]}
              </svg>
              <span>
                <span className="block font-medium text-base">{r.label}</span>
                <span className="block text-fg-muted text-sm">{r.note}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-fg-muted text-sm">
        Or{" "}
        <button
          type="button"
          onClick={onImport}
          className="rounded-xs text-fg underline decoration-border-control underline-offset-3 hover:decoration-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          open a Word or Markdown file
        </button>
      </p>
    </section>
  );
}
