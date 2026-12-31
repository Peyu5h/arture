import { cn } from "@arture/ui";
import { useEffect, useState } from "react";
import { commentsIn, type Said } from "../note/in-file";
import { type Note, notesOn } from "../note/note";
import type { PageNode, PdfSession } from "../session";
import { useSession } from "../use-session";

const row =
  "block w-full rounded-sm px-1.5 py-1.5 text-left text-xs leading-relaxed whitespace-pre-wrap break-words";

function useInFile(s: PdfSession, page: PageNode) {
  const [said, setSaid] = useState<Said[]>([]);
  const { file = "", page: n = 0 } = page.source ?? {};
  useEffect(() => {
    let off = false;
    if (file)
      commentsIn(s, { file, page: n, turn: 0, gone: [], strings: 0 }).then(
        (all) => !off && setSaid(all),
        // the page itself says when it cannot be read
        () => undefined,
      );
    return () => {
      off = true;
    };
  }, [s, file, n]);
  return said;
}

// every note, by its page, and the comments that came with the file
export function NotesPanel({ s }: { s: PdfSession }) {
  useSession(s);
  return (
    <div className="group py-3">
      {s.pages.map((p, i) => (
        <PageNotes key={p.id} s={s} page={p} n={i + 1} notes={notesOn(s, p.id)} />
      ))}
      <p className="hidden px-3 text-fg-subtle text-xs leading-relaxed only:block">
        No notes yet. Press M and click where one should be. Other PDF readers show them as
        comments.
      </p>
    </div>
  );
}

function PageNotes({
  s,
  page,
  n,
  notes,
}: {
  s: PdfSession;
  page: PageNode;
  n: number;
  notes: readonly Note[];
}) {
  const said = useInFile(s, page);
  if (!notes.length && !said.length) return null;
  const open = (id: string) => {
    const at = s.engine.store.get(id);
    if (!at || !s.vp) return;
    s.vp.activate(page.id);
    s.use("select");
    s.vp.view.y = at.y - s.vp.canvas.clientHeight / s.vp.view.zoom / 3;
    s.vp.clamp();
    s.engine.select([id]);
    s.vp.invalidate();
  };
  return (
    <section className="px-1.5 pb-3">
      <h3 className="px-1.5 pb-1 text-fg-subtle text-xs">Page {n}</h3>
      {notes.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          aria-current={s.engine.selected.includes(id)}
          onClick={() => open(id)}
          className={cn(
            row,
            "hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 aria-current:bg-surface-active",
          )}
        >
          {name || <span className="text-fg-subtle">Nothing written yet</span>}
        </button>
      ))}
      {said.map(({ by, text }) => (
        <div key={`${by} ${text}`} className={cn(row, "text-fg-muted")}>
          <span className="block text-fg-subtle">{by || "In the file"}</span>
          {text}
        </div>
      ))}
    </section>
  );
}
