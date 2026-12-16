"use client";

import { getTemplate } from "@arture/templates";
import { cn } from "@arture/ui";
import { Captions, Crop, Music, Scissors, SlidersHorizontal } from "lucide-react";
import type { AnimationSequence } from "motion/react";
import { TemplateThumb } from "@/components/template-thumb";
import { hand, t0, useLoop } from "./loop";
import { Pointer } from "./pointer";

const you = (
  <span data-s="you" className="pointer-events-none absolute top-0 left-0 z-10">
    <Pointer label="You" />
  </span>
);
const agent = (
  <span data-s="agent" className="pointer-events-none absolute top-0 left-0 z-10">
    <Pointer label="Agent" agent />
  </span>
);

const PHOTO = getTemplate("new-season-drop")!;

// photo: drag the crop in, then lift the exposure
export function PhotoDemo() {
  const scope = useLoop(({ q, point, go, press, w, h }) => {
    const val = q("expo-val");
    const setVal = (v: number) => {
      if (val) val.textContent = `+${v.toFixed(1)}`;
    };
    const corner = point("crop", 1, 1);
    const track = q("track")?.offsetWidth ?? 120;
    return [
      ["[data-s=you]", { x: w * 0.5, y: h * 1.05, opacity: 0, scale: 1 }, t0],
      ["[data-s=crop]", { top: "0%", left: "0%", right: "0%", bottom: "0%" }, t0],
      ["[data-s=knob]", { x: 0 }, t0],
      ["[data-s=expo]", { opacity: 0 }, t0],
      [setVal, [0, 0], t0],
      ["[data-s=you]", { opacity: [0, 1] }, { duration: 0.2, at: 0.3 }],
      ...go("you", { x: corner.x - 6, y: corner.y - 6 }, 0.9, 0.3),
      ...press("you"),
      [
        "[data-s=crop]",
        { right: ["0%", "12%"], bottom: ["0%", "16%"] },
        { duration: 0.8, ease: hand },
      ],
      ...go("you", { x: corner.x - w * 0.12 - 6, y: corner.y - h * 0.13 }, 0.8, "<"),
      ["[data-s=crop]", { top: ["0%", "4%"], left: ["0%", "6%"] }, { duration: 0.6, ease: hand }],
      ...go("you", point("knob"), 0.8),
      ...press("you"),
      ["[data-s=knob]", { x: [0, track * 0.6] }, { duration: 0.9, ease: hand }],
      ...go("you", { x: point("knob").x + track * 0.6, y: point("knob").y }, 0.9, "<"),
      ["[data-s=expo]", { opacity: [0, 0.16] }, { duration: 0.9, ease: hand, at: "<" }],
      [setVal, [0, 0.6], { duration: 0.9, at: "<" }],
      ["[data-s=you]", { opacity: [1, 1] }, { duration: 2.2 }],
    ];
  });

  return (
    <div ref={scope} className="demo flex h-full flex-col">
      <div className="relative flex-1 bg-canvas p-4">
        <div className="relative size-full overflow-hidden">
          <TemplateThumb
            template={PHOTO}
            className="size-full max-h-none max-w-none object-cover"
          />
          <span data-s="expo" className="pointer-events-none absolute inset-0 bg-white opacity-0" />
          <span
            data-s="crop"
            className="crop-dim absolute border border-white"
            style={{ top: "4%", left: "6%", right: "12%", bottom: "16%" }}
          >
            <i className="handle -right-1 -bottom-1" />
            <i className="handle -top-1 -left-1" />
          </span>
        </div>
      </div>
      <div className="flex items-center gap-3 border-border border-t px-3 py-2.5">
        <Crop size={13} strokeWidth={1.5} absoluteStrokeWidth className="text-fg" />
        <SlidersHorizontal
          size={13}
          strokeWidth={1.5}
          absoluteStrokeWidth
          className="text-fg-muted"
        />
        <span className="text-fg-muted">Exposure</span>
        <span data-s="track" className="relative h-px flex-1 bg-border-strong">
          <span
            data-s="knob"
            className="absolute -top-1.5 left-0 size-3 border border-fg bg-bg"
            style={{ transform: "translateX(60%)" }}
          />
        </span>
        <span data-s="expo-val" className="w-8 text-right font-mono text-fg-muted">
          +0.6
        </span>
      </div>
      {you}
    </div>
  );
}

const CAPS = ["Five days, open doors", "12 studios in Bandra", "Free for students"];

// video: trim a clip, the agent adds captions, the playhead runs
// the reel is cut from our own templates, drawn by the engine
const FRAMES = ["new-season-drop", "talk-title", "form-follows"].map((slug) => getTemplate(slug)!);

const STRIP = Array.from({ length: 10 }, (_, f) => `frame-${f}`);

export function VideoDemo() {
  const scope = useLoop(({ q, point, go, press, w, h }) => {
    const tc = q("tc");
    const setTc = (v: number) => {
      if (tc) tc.textContent = `00:${String(Math.floor(v)).padStart(2, "0")}`;
    };
    const lane = q("lane")?.offsetWidth ?? 400;
    const edge = point("clip-1", 1, 0.5);
    return [
      ["[data-s=you]", { x: w * 0.7, y: h * 1.1, opacity: 0, scale: 1 }, t0],
      ["[data-s=agent]", { x: w * 0.2, y: -20, opacity: 0, scale: 1 }, t0],
      ["[data-s=clip-1]", { flexBasis: "40%" }, t0],
      ["[data-s=head]", { x: 0 }, t0],
      ...CAPS.map((_, i): AnimationSequence[number] => [
        `[data-s=cap-${i}]`,
        { opacity: 0, scale: 0.9 },
        t0,
      ]),
      [setTc, [0, 0], t0],
      ["[data-s=you]", { opacity: [0, 1] }, { duration: 0.2, at: 0.3 }],
      ...go("you", { x: edge.x - 3, y: edge.y }, 0.9, 0.3),
      ...press("you"),
      ["[data-s=clip-1]", { flexBasis: ["40%", "28%"] }, { duration: 0.7, ease: hand }],
      ...go("you", { x: edge.x - 3 - lane * 0.12, y: edge.y }, 0.7, "<"),
      ["[data-s=you]", { opacity: [1, 0] }, { duration: 0.3, at: "+0.2" }],
      ["[data-s=agent]", { opacity: [0, 1] }, { duration: 0.2 }],
      ...go("agent", point("auto"), 0.8, "<"),
      ...press("agent"),
      ...CAPS.map((_, i): AnimationSequence[number] => [
        `[data-s=cap-${i}]`,
        { opacity: [0, 1], scale: [0.9, 1] },
        { type: "spring", stiffness: 420, damping: 28, at: i === 0 ? "+0.1" : "+0.15" },
      ]),
      ["[data-s=agent]", { opacity: [1, 0] }, { duration: 0.3 }],
      ["[data-s=head]", { x: [0, lane - 2] }, { duration: 3.2, ease: "linear" }],
      [setTc, [0, 24], { duration: 3.2, ease: "linear", at: "<" }],
      ["[data-s=head]", { x: [lane - 2, lane - 2] }, { duration: 1 }],
    ];
  });

  return (
    <div ref={scope} className="demo grid h-full md:grid-cols-5">
      <div className="relative flex flex-col border-border bg-canvas p-4 md:col-span-2 md:border-r">
        <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-fg md:aspect-auto md:min-h-0 md:flex-1">
          <TemplateThumb template={FRAMES[0]!} className="absolute inset-0 m-auto" />
          <span className="absolute bottom-2 left-2 bg-fg/80 px-1.5 py-0.5 text-bg">
            Five days, open doors
          </span>
        </div>
        <p className="mt-2 flex items-center justify-between font-mono text-2xs text-fg-subtle">
          <span data-s="tc">00:24</span>
          <span>1080 × 1080 · 30 fps</span>
        </p>
      </div>
      <div className="flex flex-col gap-1.5 p-3 md:col-span-3">
        <div className="flex items-center gap-2 pb-1">
          <Scissors size={13} strokeWidth={1.5} absoluteStrokeWidth />
          <span className="text-fg-muted">Design week reel</span>
          <span
            data-s="auto"
            className="ml-auto flex items-center gap-1 border border-border-strong px-2 py-1"
          >
            <Captions size={12} strokeWidth={1.5} absoluteStrokeWidth /> Auto captions
          </span>
        </div>
        <div className="flex justify-between font-mono text-2xs text-fg-muted tabular-nums">
          {["00:00", "00:06", "00:12", "00:18", "00:24"].map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div data-s="lane" className="relative flex flex-col gap-1.5">
          <div className="flex h-12 gap-0.5">
            {["clip-0", "clip-1", "clip-2"].map((c, i) => (
              <div
                key={c}
                data-s={c}
                className="relative overflow-hidden border border-border-strong"
                style={{ flexBasis: ["30%", "28%", "24%"][i], flexShrink: 0 }}
              >
                <div className="flex h-full gap-px bg-fg">
                  {STRIP.map((f) => (
                    <TemplateThumb key={f} template={FRAMES[i]!} className="h-full max-w-none" />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex h-6 gap-1">
            {CAPS.map((c, i) => (
              <span
                key={c}
                data-s={`cap-${i}`}
                className="flex flex-1 items-center truncate bg-highlight px-1.5 text-2xs text-highlight-fg"
              >
                {c}
              </span>
            ))}
          </div>
          <div className="flex h-6 items-center gap-2">
            <Music
              size={12}
              strokeWidth={1.5}
              absoluteStrokeWidth
              className="shrink-0 text-fg-subtle"
            />
            <div className="wave h-full flex-1" />
          </div>
          <span
            data-s="head"
            className="absolute -top-1 bottom-0 left-0 w-px bg-brand"
            style={{ transform: "translateX(0)" }}
          />
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-1.5 border-border border-t pt-3">
          <span className="mr-1 font-mono text-2xs text-fg-subtle uppercase tracking-wide">
            Export
          </span>
          {["Reel 9:16", "Post 1:1", "Story 9:16", "Shorts"].map((f, i) => (
            <span
              key={f}
              className={cn(
                "border px-2 py-0.5",
                i < 2 ? "border-fg" : "border-border text-fg-muted",
              )}
            >
              {f}
            </span>
          ))}
        </div>
      </div>
      {you}
      {agent}
    </div>
  );
}
