import { addressOf, annotate, LONGEST, type Note, shortAddress } from "@arture/sheet";
import { Input } from "@arture/ui";
import { ArrowUpRight, Pencil } from "lucide-react";
import {
  type KeyboardEvent,
  type RefObject,
  type SyntheticEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { icon, tool } from "./bar/icons";
import type { Session } from "./session";
import { useSteps } from "./use-session";
import { HEAD, type Layout } from "./view/layout";

const GAP = 6;
const stop = (e: SyntheticEvent) => e.stopPropagation();

// under the chosen cell, or over it where there is no room below
export function placeCard(el: HTMLElement | null, s: Session, at: Layout) {
  if (!el) return;
  const b = at.box(s.area);
  const low = b.y + b.h + GAP;
  const y = low + el.offsetHeight > at.h ? b.y - el.offsetHeight - GAP : low;
  const left = Math.max(at.side + GAP, Math.min(b.x, at.w - el.offsetWidth - GAP));
  const out = b.y + b.h < HEAD || b.y > at.h || b.x + b.w < at.side || b.x > at.w;
  el.style.transform = `translate(${left}px, ${Math.max(HEAD + GAP, y)}px)`;
  el.style.visibility = out ? "hidden" : "";
}

// what hangs on the chosen cell: its note, and the page it or its words lead to
export function NoteCard({ s, card }: { s: Session; card: RefObject<HTMLDivElement | null> }) {
  useSteps(s);
  const { at } = s.sel;
  const note = s.sheet.noteAt(at.r, at.c);
  const link = note?.link ?? addressOf(s.sheet.text(at.r, at.c));
  if (s.editing.open || s.chart || !(s.noting || note?.text || link)) return null;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: what is copied or pressed in it is its own
    <div
      ref={card}
      data-note
      onCopy={stop}
      onCut={stop}
      onPaste={stop}
      onContextMenu={stop}
      className="absolute top-0 left-0 z-(--z-float) w-max max-w-64 rounded-md border border-border bg-surface-raised text-xs shadow-md"
    >
      {s.noting ? (
        <Edit key={s.sheet.key(at.r, at.c)} s={s} note={note} />
      ) : (
        <div className="flex items-start gap-1 p-1 pl-2.5">
          <div className="min-w-0 flex-1 py-1.5">
            {link && (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-0.5 flex items-center gap-1 rounded-xs font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="truncate">{shortAddress(link)}</span>
                <ArrowUpRight size={12} strokeWidth={1.5} aria-hidden className="shrink-0" />
              </a>
            )}
            {note?.text && (
              <p className="max-h-40 select-text overflow-y-auto whitespace-pre-wrap break-words text-fg">
                {note.text}
              </p>
            )}
          </div>
          {note && (
            <button type="button" aria-label="Edit the note" onClick={s.note} className={tool}>
              <Pencil {...icon} size={12} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Edit({ s, note }: { s: Session; note: Note | undefined }) {
  const words = useRef<HTMLTextAreaElement>(null);
  const [link, setLink] = useState(note?.link ?? "");
  const wrong = !!link.trim() && !addressOf(link, true);
  useEffect(() => words.current?.focus(), []);
  const set = (patch: Note, what: string) =>
    annotate(s.book, s.sheet, s.sel.at, patch, `${what} ${s.sheet.key(s.sel.at.r, s.sel.at.c)}`);
  const onKey = (e: KeyboardEvent) => {
    e.stopPropagation();
    const line = e.key === "Enter" && !e.shiftKey && e.target !== words.current;
    const done = e.key === "Enter" && (e.metaKey || e.ctrlKey);
    if (e.key !== "Escape" && !line && !done) return;
    e.preventDefault();
    s.noting = false;
    s.changed();
    s.focus();
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keys of the two fields in it
    <div className="w-60 space-y-1.5 p-2" onKeyDown={onKey}>
      <textarea
        ref={words}
        aria-label="Note"
        placeholder="Note"
        rows={3}
        maxLength={LONGEST.text}
        defaultValue={note?.text}
        onChange={(e) => set({ text: e.target.value }, "note")}
        className="w-full resize-none rounded-sm border border-border-strong bg-bg px-2 py-1.5 text-xs outline-none placeholder:text-fg-subtle hover:border-border-control focus:border-ring focus:ring-3 focus:ring-ring/20"
      />
      <Input
        aria-label="Link"
        placeholder="Link, such as example.com"
        inputMode="url"
        value={link}
        aria-invalid={wrong}
        maxLength={LONGEST.link}
        onChange={(e) => {
          setLink(e.target.value);
          const to = addressOf(e.target.value, true);
          if (to || !e.target.value.trim()) set({ link: to }, "link");
        }}
        className="h-7 text-xs"
      />
    </div>
  );
}
