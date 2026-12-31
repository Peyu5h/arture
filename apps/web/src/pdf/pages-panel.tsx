import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
  cn,
  Tooltip,
} from "@arture/ui";
import { FilePlus2, Files, RotateCw, Trash2 } from "lucide-react";
import { type KeyboardEvent, type MouseEvent, useEffect, useRef, useState } from "react";
import { CommandItems } from "@/components/command-items";
import { ready } from "@/lib/command";
import { command } from "./commands";
import { drawerClass } from "./drawers";
import { PAGES_LIST } from "./keys";
import { movePages, removePages } from "./pages";
import type { PageNode, PdfSession } from "./session";
import { Thumb } from "./thumb";
import { useSession } from "./use-session";
import { showPage } from "./view";

const MENU = [
  "turn-left",
  "turn-right",
  "-",
  "page-copy",
  "page-blank",
  "page-files",
  "-",
  "page-out",
  "-",
  "page-delete",
];
const BAR = [
  ["page-files", Files],
  ["page-blank", FilePlus2],
  ["turn-right", RotateCw],
  ["page-delete", Trash2],
] as const;

export function PagesPanel({ s, open: shown }: { s: PdfSession; open: boolean }) {
  useSession(s);
  const list = useRef<HTMLOListElement>(null);
  // where a dragged page would go: before the page with this number
  const [gap, setGap] = useState<number | null>(null);
  const { pages, chosen, page: open } = s;
  const from = useRef(0);

  const choose = (e: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }, i: number) => {
    const { id } = pages[i]!;
    if (e.shiftKey) {
      const [a, b] = [Math.min(from.current, i), Math.max(from.current, i)];
      return s.choose(pages.slice(a, b + 1).map((p) => p.id));
    }
    from.current = i;
    if (e.metaKey || e.ctrlKey) {
      const next = new Set(chosen.size || !open ? chosen : [open.id]);
      if (!next.delete(id)) next.add(id);
      return s.choose(next);
    }
    s.choose([id]);
    if (s.vp) showPage(s.vp, id);
  };

  const moved = () => pages.map((p) => p.id).filter((id) => chosen.has(id));
  const keys = (e: KeyboardEvent, i: number) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && e.altKey) {
      e.preventDefault();
      const ids = chosen.has(pages[i]!.id) ? moved() : [pages[i]!.id];
      const at = pages.map((p) => p.id);
      const edge = step > 0 ? at.indexOf(ids.at(-1)!) + 2 : at.indexOf(ids[0]!) - 1;
      if (edge >= 0 && edge <= pages.length) movePages(s, ids, at[edge] ?? null);
    } else if (step && pages[i + step]) {
      e.preventDefault();
      choose({ shiftKey: e.shiftKey, metaKey: false, ctrlKey: false }, i + step);
      list.current?.querySelectorAll("button")[i + step]?.focus();
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      removePages(s, chosen.size ? moved() : [pages[i]!.id]);
    } else if (e.key === "a" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      s.choose(pages.map((p) => p.id));
    }
  };

  // the list follows the page that is read
  const openId = open?.id;
  useEffect(() => {
    const el = openId && list.current?.querySelector(`[data-page="${openId}"]`);
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [openId]);

  return (
    <aside
      aria-label="Pages"
      className={cn(
        "flex w-44 shrink-0 flex-col border-border border-r bg-surface",
        drawerClass(shown),
      )}
    >
      <div className="flex h-9 shrink-0 items-center justify-between border-border border-b px-3">
        <h2 className="font-medium text-xs">
          {chosen.size > 1
            ? `${chosen.size} of ${pages.length} pages`
            : pages.length === 1
              ? "1 page"
              : `${pages.length} pages`}
        </h2>
      </div>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <ol
            ref={list}
            id={PAGES_LIST}
            className="min-h-0 flex-1 overflow-y-auto py-2"
            onDragLeave={(e) =>
              !e.currentTarget.contains(e.relatedTarget as Element) && setGap(null)
            }
            onDragEnd={() => setGap(null)}
          >
            {pages.map((p, i) => (
              <Row
                key={p.id}
                s={s}
                page={p}
                n={i + 1}
                open={p.id === openId}
                on={chosen.has(p.id)}
                line={gap === i ? "top" : gap === i + 1 && i === pages.length - 1 ? "bottom" : null}
                onChoose={(e) => choose(e, i)}
                onMenu={() => !chosen.has(p.id) && s.choose([p.id])}
                onKeys={(e) => keys(e, i)}
                onDrag={() => {
                  if (!chosen.has(p.id)) s.choose([p.id]);
                }}
                onOver={(below) => setGap(below ? i + 1 : i)}
                onDrop={() => {
                  if (gap !== null) movePages(s, moved(), beforeAt(pages, chosen, gap));
                  setGap(null);
                }}
              />
            ))}
          </ol>
        </ContextMenuTrigger>
        <ContextMenuContent aria-label="Page actions">
          <CommandItems ctx={s} find={command} ids={MENU} />
        </ContextMenuContent>
      </ContextMenu>
      <div
        role="toolbar"
        aria-label="Page actions"
        className="flex h-10 shrink-0 items-center justify-around border-border border-t px-2"
      >
        {BAR.map(([id, Icon]) => {
          const cmd = command(id);
          const label = cmd.name?.(s) ?? cmd.label;
          return (
            <Tooltip key={id} label={label} side="top">
              <Button
                variant="ghost"
                size="icon"
                aria-label={label}
                disabled={!ready(s, cmd)}
                onClick={() => cmd.run(s)}
              >
                <Icon strokeWidth={1.5} absoluteStrokeWidth />
              </Button>
            </Tooltip>
          );
        })}
      </div>
    </aside>
  );
}

// the first page from there on that is not itself being moved
const beforeAt = (pages: PageNode[], moving: ReadonlySet<string>, at: number) =>
  pages.slice(at).find((p) => !moving.has(p.id))?.id ?? null;

type Row = {
  s: PdfSession;
  page: PageNode;
  n: number;
  open: boolean;
  on: boolean;
  line: "top" | "bottom" | null;
  onChoose: (e: MouseEvent) => void;
  onMenu: () => void;
  onKeys: (e: KeyboardEvent) => void;
  onDrag: () => void;
  onOver: (below: boolean) => void;
  onDrop: () => void;
};
const DRAG = "application/x-arture-pages";

function Row({
  s,
  page,
  n,
  open,
  on,
  line,
  onChoose,
  onMenu,
  onKeys,
  onDrag,
  onOver,
  onDrop,
}: Row) {
  return (
    <li className="relative px-2">
      {line && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-x-3 h-0.5 bg-accent",
            line === "top" ? "-top-px" : "-bottom-px",
          )}
        />
      )}
      <button
        type="button"
        data-page={page.id}
        aria-label={`Page ${n}`}
        aria-current={open ? "page" : undefined}
        aria-pressed={on}
        draggable
        onClick={onChoose}
        onContextMenu={onMenu}
        onKeyDown={onKeys}
        onDragStart={(e) => {
          onDrag();
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData(DRAG, page.id);
        }}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes(DRAG)) return;
          e.preventDefault();
          const r = e.currentTarget.getBoundingClientRect();
          onOver(e.clientY > r.top + r.height / 2);
        }}
        onDrop={(e) => {
          if (!e.dataTransfer.types.includes(DRAG)) return;
          e.preventDefault();
          e.stopPropagation();
          onDrop();
        }}
        className={cn(
          "flex w-full flex-col items-center gap-1 rounded-sm py-2 text-fg-muted text-xs tabular-nums hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
          on && "bg-surface-active text-fg",
          open && "font-medium text-fg",
        )}
      >
        <span className={cn("ring-1 ring-border", open && "ring-2 ring-fg")}>
          <Thumb s={s} page={page} />
        </span>
        {n}
      </button>
    </li>
  );
}
