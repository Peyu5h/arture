import type { Editor } from "@tiptap/core";
import { fill } from "../edit/fill";
import { PageArt, STARTS } from "./start-art";
import { useEditorValue } from "./use-editor";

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
  const start = async (what: (typeof STARTS)[number]["id"]) => {
    if (what !== "blank") await fill(id, editor, what);
    editor.commands.focus("start");
  };
  return (
    <section
      aria-label="Start from"
      data-chrome
      // over the empty page, so choosing one moves nothing
      className="doc-starts absolute inset-x-0"
    >
      <ul className="grid gap-x-6 border-border border-t sm:grid-cols-2">
        {STARTS.map((r) => (
          <li key={r.id} className="border-border border-b">
            <button
              type="button"
              onClick={() => void start(r.id)}
              className="group flex w-full items-center gap-3.5 rounded-sm px-1 py-2.5 text-left transition-colors duration-(--duration-fast) hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
            >
              <PageArt
                id={r.id}
                className="w-10 shrink-0 border border-border-strong bg-surface-raised text-fg-muted group-hover:text-fg"
              />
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
          className="rounded-xs text-fg underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
        >
          open a Word or Markdown file
        </button>
      </p>
    </section>
  );
}
