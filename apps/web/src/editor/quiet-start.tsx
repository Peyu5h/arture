"use client";

import type { Engine } from "@arture/engine";
import { Heading, ImagePlus, LayoutTemplate, type LucideIcon, MessageSquare } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Panel } from "./rail";
import type { Viewport } from "./viewport";

// four ways to begin, on the first page while there is nothing on it. never part of the design
export function QuietStart({
  vp,
  engine,
  pageId,
  onPanel,
}: {
  vp: Viewport;
  engine: Engine;
  pageId: string;
  onPanel: (p: Panel) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => vp.scrollFrom(ref.current!), [vp]);
  useEffect(
    () =>
      vp.onPaint(() => {
        const [el, page] = [ref.current, vp.screenBox(pageId)];
        if (!el || !page) return;
        el.style.visibility = page.w < 240 || page.h < 240 ? "hidden" : "";
        const [x, y] = [page.x + page.w / 2, page.y + page.h / 2];
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -50%)`;
      }),
    [vp, pageId],
  );
  const write = async () => {
    const { BASICS, textOps } = await import("./insert/text-presets");
    const page = engine.store.get(pageId);
    if (!page) return;
    const ops = textOps(BASICS[0]!, pageId, page.w / 2, page.h / 2, page.w / 1080);
    const id = vp.apply("Add headline", ops).ids.tmp_1;
    if (id) vp.editText(id, true);
  };
  const starts: [label: string, Icon: LucideIcon, run: () => void][] = [
    ["Describe it to Arture", MessageSquare, () => onPanel("ask")],
    ["Start from a design", LayoutTemplate, () => onPanel("templates")],
    ["Add a photo", ImagePlus, () => onPanel("photos")],
    ["Write a headline", Heading, () => void write()],
  ];
  return (
    <div
      ref={ref}
      // on the page, which is white in either theme
      className="pointer-events-none absolute top-0 left-0 w-52 text-[#6b675f] max-md:hidden"
      style={{ visibility: "hidden" }}
    >
      <p className="mb-1.5 px-2 text-[#8a867d] text-xs">Empty page. Begin with</p>
      <ul>
        {starts.map(([label, Icon, run]) => (
          <li key={label}>
            <button
              type="button"
              onClick={run}
              className="pointer-events-auto flex h-8 w-full items-center gap-2.5 rounded-sm px-2 text-sm transition-colors duration-(--duration-fast) hover:bg-black/5 hover:text-[#1f1d1a] focus-visible:outline-2 focus-visible:outline-ring active:bg-black/10"
            >
              <Icon size={15} strokeWidth={1.5} absoluteStrokeWidth />
              {label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
