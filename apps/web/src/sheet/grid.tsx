"use client";

import { type Cell, cellName, rectOf } from "@arture/sheet";
import { ContextMenu, ContextMenuTrigger, cn } from "@arture/ui";
import { useTheme } from "next-themes";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { ChartBar, followChart } from "./chart/bar";
import { Charts } from "./chart/charts";
import { ChoiceMenu } from "./choice-menu";
import { copy, put } from "./clipboard";
import { Field } from "./field";
import { FilterMenu } from "./filter-menu";
import { type Asks, onGridKey } from "./keys";
import { GridMenu } from "./menu";
import { NoteCard, placeCard } from "./note-card";
import type { Session } from "./session";
import { Suggestions } from "./suggestions";
import { useSteps } from "./use-session";
import { GridView } from "./view/grid";
import { Grips, placeGrips } from "./view/grips";
import { HEAD } from "./view/layout";
import { listen } from "./view/pointer";
import { SIZE } from "./view/text";
import { tones } from "./view/theme";

export function Grid({ s, onFind }: { s: Session; onFind: Asks["find"] }) {
  useSteps(s);
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const spacer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  const view = useRef<GridView | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const grips = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const plain = useRef(false);
  const [filter, setFilter] = useState<{ c: number; at: DOMRect } | null>(null);
  const [choice, setChoice] = useState<{ cell: Cell; at: DOMRect } | null>(null);
  const dark = useTheme().resolvedTheme === "dark";

  useEffect(() => {
    const v = new GridView(s, root.current!, scroller.current!, spacer.current!, canvas.current!);
    view.current = v;
    const fine = matchMedia("(pointer: fine)").matches;
    s.focus = () => {
      const words = s.noting && card.current?.querySelector("textarea");
      if (words) return words.focus();
      const el = field.current!;
      // a phone brings up its keyboard only once something is typed
      const mode = fine || s.editing.open ? "" : "none";
      if (el.inputMode !== mode) {
        el.inputMode = mode;
        el.blur();
      }
      el.focus({ preventScroll: true });
    };
    const place = () => {
      const { layout: at } = v;
      const o = s.editing.open;
      const cell = o && o.sheet === s.sheet.id ? o.at : s.sel.at;
      const b = at.box(s.sheet.mergeAt(cell.r, cell.c) ?? rectOf(cell));
      const el = holder.current!;
      const x = Math.max(o ? 0 : at.side, b.x - 1);
      el.style.transform = `translate(${x}px, ${Math.min(at.h - 20, Math.max(0, b.y - 1))}px)`;
      el.style.minWidth = `${b.w + 1}px`;
      el.style.maxWidth = `${Math.max(b.w + 1, at.w - x - 8)}px`;
      el.style.minHeight = `${b.h + 1}px`;
      const f = floor.current!;
      f.style.clipPath = `inset(${HEAD + at.fy}px 0 0 ${at.side + at.fx}px)`;
      f.style.width = `${at.w}px`;
      f.style.height = `${at.h}px`;
      const inner = f.firstElementChild as HTMLElement | null;
      if (inner) inner.style.transform = `translate(${at.side - at.sx}px, ${HEAD - at.sy}px)`;
      followChart(bar.current, s, at);
      placeGrips(grips.current, s, at);
      placeCard(card.current, s, at);
    };
    v.onDraw = place;
    place();
    const off = listen(v, { onFilter: (c) => ask(c), onList: () => list() });
    const ask = (c: number) => {
      const f = s.sheet.filter;
      if (f && c >= f.c0 && c <= f.c1)
        setFilter({ c, at: v.place({ r0: f.r0, r1: f.r0, c0: c, c1: c }) });
    };
    const list = () => {
      const { at: cell } = s.sel;
      if (s.sheet.checkAt(cell.r, cell.c)?.kind === "list")
        setChoice({ cell, at: v.place(s.sheet.mergeAt(cell.r, cell.c) ?? rectOf(cell)) });
    };
    asks.current = { find: onFind, filter: ask, list };
    if (fine) s.focus();
    return () => {
      off();
      v.close();
    };
  }, [s, onFind]);
  const asks = useRef<Asks>({ find: onFind, filter: () => {}, list: () => {} });

  const { sheet, sel, editing } = s;
  const o = editing.open;
  const here = !!o && o.sheet === sheet.id;
  const at = o?.at ?? sel.at;
  const style = sheet.style(at.r, at.c);
  const size = (style.size ?? SIZE) * s.zoom;

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          ref={root}
          style={Object.fromEntries(tones(dark).map((c, i) => [`--tone-${i}`, c])) as CSSProperties}
          className="relative min-h-0 flex-1 select-none overflow-hidden bg-surface text-sm"
          onCopy={(e) => {
            if (editing.open || s.chart) return;
            e.preventDefault();
            copy(s, e.clipboardData);
          }}
          onCut={(e) => {
            if (editing.open || s.chart) return;
            e.preventDefault();
            copy(s, e.clipboardData, true);
          }}
          onPaste={(e) => {
            if (editing.open) return;
            e.preventDefault();
            put(s, e.clipboardData, plain.current);
          }}
        >
          <div
            ref={scroller}
            tabIndex={-1}
            className="absolute inset-0 overflow-auto overscroll-none"
          >
            <div ref={spacer} />
          </div>
          <canvas ref={canvas} aria-hidden className="pointer-events-none absolute top-0 left-0" />
          <div
            ref={floor}
            // a wheel over a chart goes on to the cells under it
            onWheel={(e) => scroller.current?.scrollBy(e.deltaX, e.deltaY)}
            className="pointer-events-none absolute top-0 left-0"
          >
            <div className="absolute">
              <Charts s={s} />
            </div>
          </div>
          <Grips view={view} grips={grips} />
          <ChartBar s={s} bar={bar} />
          <NoteCard s={s} card={card} />
          {/* the field that has the focus stays the same one, so moving is told here */}
          <output className="sr-only">{!o && `${cellName(at)} ${sheet.text(at.r, at.c)}`}</output>
          <div
            ref={holder}
            data-editing={here || undefined}
            className={cn(
              "absolute top-0 left-0 w-max bg-surface",
              here
                ? "z-(--z-float) shadow-md outline-2 outline-selection"
                : "pointer-events-none opacity-0",
            )}
          >
            <Field
              s={s}
              where="cell"
              field={field}
              shown=""
              label={`Cell ${cellName(at)}, ${sheet.text(at.r, at.c) || "empty"}`}
              className="h-full px-[7px] pt-[4.5px] pb-[2px]"
              style={{
                fontSize: size,
                lineHeight: 1.35,
                minHeight: "inherit",
                fontWeight: style.bold ? 600 : 400,
                fontStyle: style.italic ? "italic" : undefined,
              }}
              onKey={(e) => {
                plain.current = e.shiftKey && e.key.toLowerCase() === "v";
                if (s.chart && (e.key === "Delete" || e.key === "Backspace")) {
                  s.dropChart();
                  return true;
                }
                return onGridKey(s, view.current!, e, asks.current);
              }}
            />
            {here && o.where === "cell" && <Suggestions s={s} />}
          </div>
        </div>
      </ContextMenuTrigger>
      <GridMenu s={s} />
      {filter && (
        <FilterMenu
          s={s}
          c={filter.c}
          at={filter.at}
          onClose={() => {
            setFilter(null);
            s.focus();
          }}
        />
      )}
      {choice && (
        <ChoiceMenu
          s={s}
          {...choice}
          onClose={() => {
            setChoice(null);
            s.focus();
          }}
        />
      )}
    </ContextMenu>
  );
}
