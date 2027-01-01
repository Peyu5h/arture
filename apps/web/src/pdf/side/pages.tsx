import { ContextMenu, ContextMenuContent, ContextMenuTrigger, cn, Tooltip } from "@arture/ui";
import { Crop, FilePlus2, Files, RotateCw, Trash2 } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { CommandItems } from "@/components/command-items";
import { iconBtn } from "@/editor/toolbar";
import { ready } from "@/lib/command";
import { command } from "../commands";
import { PAGES_LIST } from "../keys";

import { movePages, removePages } from "../pages";
import type { PageNode, PdfSession } from "../session";
import { useSession } from "../use-session";
import { showPage } from "../view";
import { Tile } from "./page-tile";

const MENU = [
  "turn-left",
  "turn-right",
  "page-crop",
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
  ["page-crop", Crop],
  ["page-delete", Trash2],
] as const;

export function PagesPanel({ s }: { s: PdfSession }) {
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
    const across = list.current
      ? getComputedStyle(list.current).gridTemplateColumns.split(" ").length
      : 1;
    const way = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across }[e.key];
    // a page is carried one place at a time
    const step = way && e.altKey ? Math.sign(way) : way;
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
    <>
      <div className="sticky top-0 z-10 flex h-10 shrink-0 items-center justify-between bg-surface pr-1.5 pl-3">
        <h3 className="text-fg-subtle text-xs">
          {chosen.size > 1
            ? `${chosen.size} of ${pages.length} pages`
            : pages.length === 1
              ? "1 page"
              : `${pages.length} pages`}
        </h3>
        <div role="toolbar" aria-label="Page actions" className="flex">
          {BAR.map(([id, Icon]) => {
            const cmd = command(id);
            const label = cmd.name?.(s) ?? cmd.label;
            return (
              <Tooltip key={id} label={label}>
                <button
                  type="button"
                  aria-label={label}
                  disabled={!ready(s, cmd)}
                  onClick={() => cmd.run(s)}
                  className={cn(iconBtn, "size-7")}
                >
                  <Icon size={15} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
                </button>
              </Tooltip>
            );
          })}
        </div>
      </div>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <ol
            ref={list}
            id={PAGES_LIST}
            className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] content-start gap-1 px-1.5 pb-3"
            onDragLeave={(e) =>
              !e.currentTarget.contains(e.relatedTarget as Element) && setGap(null)
            }
            onDragEnd={() => setGap(null)}
          >
            {pages.map((p, i) => (
              <Tile
                key={p.id}
                s={s}
                page={p}
                n={i + 1}
                open={p.id === openId}
                on={chosen.has(p.id)}
                line={
                  gap === i ? "before" : gap === i + 1 && i === pages.length - 1 ? "after" : null
                }
                onChoose={(e) => choose(e, i)}
                onMenu={() => !chosen.has(p.id) && s.choose([p.id])}
                onKeys={(e) => keys(e, i)}
                onDrag={() => {
                  if (!chosen.has(p.id)) s.choose([p.id]);
                }}
                onOver={(after) => setGap(after ? i + 1 : i)}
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
    </>
  );
}

// the first page from there on that is not itself being moved
const beforeAt = (pages: PageNode[], moving: ReadonlySet<string>, at: number) =>
  pages.slice(at).find((p) => !moving.has(p.id))?.id ?? null;
