import type { Editor } from "@tiptap/core";
import dynamic from "next/dynamic";
import { useState } from "react";
import { fill } from "../edit/fill";
import type { Page } from "../session";
import { PageArt, STARTS } from "./start-art";

const Library = dynamic(() => import("@/components/library/library"), { ssr: false });
const link =
  "rounded-xs text-fg underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:py-1.5";

export default function StartList({
  id,
  editor,
  page,
  onImport,
}: {
  id: string;
  editor: Editor;
  page: Page;
  onImport: () => void;
}) {
  const [all, setAll] = useState(false);
  const start = async (what: string) => {
    if (what !== "blank") await fill(id, editor, page, what);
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
        Or look through{" "}
        <button type="button" onClick={() => setAll(true)} className={link}>
          all templates
        </button>{" "}
        or{" "}
        <button type="button" onClick={onImport} className={link}>
          open a Word or Markdown file
        </button>
      </p>
      {all && <Library kind="doc" open onOpenChange={setAll} onPick={(s) => void start(s.id)} />}
    </section>
  );
}
