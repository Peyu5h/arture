"use client";

import { cn } from "@arture/ui";
import { Circle, Frame, MousePointer2, PenTool, Square, Type } from "lucide-react";
import type { AnimationSequence } from "motion/react";
import { hand, t0, useLoop } from "./loop";
import { Pointer } from "./pointer";

const TOOLS = [
  { id: "move", icon: MousePointer2 },
  { id: "frame", icon: Frame },
  { id: "rect", icon: Square },
  { id: "ellipse", icon: Circle },
  { id: "text", icon: Type },
  { id: "pen", icon: PenTool },
];
const SWATCHES = ["#10192b", "#f7b733", "#e5482a", "#f4efe4"];
// wireframe blocks sit where the finished layers land
const WIRE = ["wire-sun", "wire-kicker", "wire-title", "wire-title2", "wire-line", "wire-cta"];
const LAYERS = ["s-bg", "s-sun", "s-arch", "s-kicker", "s-title", "s-line", "s-cta"];

// scripted editor: the agent drafts from a wireframe, then you restyle it
export function Studio({ className }: { className?: string }) {
  const scope = useLoop(({ q, point, go, press, w, h }) => {
    const tool = (id: string, at = "<"): AnimationSequence => [
      ["[data-s=tool-hi]", { y: q(`tool-${id}`)?.offsetTop ?? 0 }, { duration: 0.25, at }],
    ];
    const hidden = "inset(-12% 100% -12% -12%)";
    const shown = "inset(-12% -12% -12% -12%)";
    const lift = (q("board")?.offsetHeight ?? 400) * -0.05;
    const size = q("size");
    const setSize = (v: number) => {
      if (size) size.textContent = String(Math.round(v));
    };
    const title = point("wire-title", 0.4, 1);
    return [
      ["[data-s=you]", { x: w * 0.9, y: h * 0.95, opacity: 0, scale: 1 }, t0],
      ["[data-s=agent]", { x: w * 0.2, y: h * 0.05, opacity: 0, scale: 1 }, t0],
      ["[data-s=marquee]", { opacity: 0, scaleX: 0, scaleY: 0 }, t0],
      ["[data-s=wire]", { opacity: 1 }, t0],
      ["[data-s=sel]", { opacity: 0 }, t0],
      ["[data-s=sw-ring]", { opacity: 0 }, t0],
      ["[data-s=pin]", { opacity: 0, scale: 0.8 }, t0],
      ["[data-s=s-title]", { y: 0, scale: 1 }, t0],
      ["[data-s=s-cta]", { backgroundColor: "#f7b733", color: "#10192b" }, t0],
      ...LAYERS.map((l): AnimationSequence[number] => [`[data-s=${l}]`, { clipPath: hidden }, t0]),
      [setSize, [96, 96], t0],
      ["[data-s=board]", { opacity: [0, 1] }, { duration: 0.4 }],
      ["[data-s=agent]", { opacity: [0, 1] }, { duration: 0.2 }],
      ...tool("frame"),
      ...go("agent", point("board", 0.06, 0.06), 0.9),
      ...press("agent"),
      [
        "[data-s=marquee]",
        { opacity: [0, 1], scaleX: [0, 1], scaleY: [0, 1] },
        { duration: 0.9, ease: hand },
      ],
      ...go("agent", point("board", 0.94, 0.94), 0.9, "<"),
      ["[data-s=marquee]", { opacity: [1, 0] }, { duration: 0.2 }],
      ["[data-s=wire]", { opacity: [1, 0] }, { duration: 1.4, at: "<" }],
      ...LAYERS.map((l, i): AnimationSequence[number] => [
        `[data-s=${l}]`,
        { clipPath: [hidden, shown] },
        { duration: 0.55, ease: hand, at: i === 0 ? "<" : "-0.4" },
      ]),
      ["[data-s=agent]", { opacity: [1, 0] }, { duration: 0.3, at: "+0.2" }],
      ["[data-s=you]", { opacity: [0, 1] }, { duration: 0.2 }],
      ...go("you", point("tool-move"), 0.7),
      ...press("you"),
      ...tool("move", "<"),
      ...go("you", title, 0.9),
      ...press("you"),
      ["[data-s=sel]", { opacity: [0, 1] }, { duration: 0.12, at: "<" }],
      ["[data-s=s-title]", { y: [0, lift] }, { duration: 0.6, ease: hand }],
      ...go("you", { x: title.x, y: title.y + lift }, 0.6, "<"),
      ...go("you", point("tool-text"), 0.7),
      ...press("you"),
      ...tool("text", "<"),
      ...go("you", point("size"), 0.8),
      ...press("you"),
      [setSize, [96, 120], { duration: 0.7 }],
      ["[data-s=s-title]", { scale: [1, 1.24] }, { duration: 0.7, ease: hand, at: "<" }],
      ...go("you", point("sw-2"), 0.7),
      ...press("you"),
      ["[data-s=sw-ring]", { opacity: [0, 1] }, { duration: 0.15, at: "<" }],
      [
        "[data-s=s-cta]",
        { backgroundColor: ["#f7b733", "#e5482a"], color: ["#10192b", "#ffffff"] },
        { duration: 0.3, at: "<" },
      ],
      ["[data-s=agent]", { opacity: [0, 1] }, { duration: 0.2, at: "+0.3" }],
      ...go("agent", point("pin", 1.04, 0.7), 0.8, "<"),
      [
        "[data-s=pin]",
        { opacity: [0, 1], scale: [0.8, 1] },
        { type: "spring", stiffness: 400, damping: 28 },
      ],
      ["[data-s=board]", { opacity: [1, 0] }, { duration: 0.4, at: "+2.4" }],
    ];
  });

  return (
    <div ref={scope} className={cn("studio sheet relative overflow-hidden rounded-md", className)}>
      <div className="flex h-9 items-center gap-3 border-border border-b px-3 text-xs">
        <span className="font-medium">Design week poster</span>
        <span className="text-fg-subtle">Studio Lumen</span>
        <span className="ml-auto flex items-center gap-1.5 text-fg-muted">
          <span className="size-1.5 rounded-full bg-success" /> Saved
        </span>
        <span className="flex -space-x-1">
          <span className="grid size-5 place-items-center rounded-full bg-fg text-2xs text-bg">
            Y
          </span>
          <span className="grid size-5 place-items-center rounded-full bg-brand text-2xs text-white">
            A
          </span>
        </span>
      </div>
      <div className="studio-body">
        <div className="relative flex flex-col items-center gap-1 border-border border-r py-2">
          <span
            data-s="tool-hi"
            className="absolute top-0 left-1/2 -ml-3.5 size-7 rounded-sm bg-accent"
          />
          {TOOLS.map((t) => (
            <span
              key={t.id}
              data-s={`tool-${t.id}`}
              className="studio-tool relative grid size-7 place-items-center"
            >
              <t.icon size={14} strokeWidth={1.5} absoluteStrokeWidth />
            </span>
          ))}
        </div>
        <div
          data-s="canvas"
          className="studio-canvas relative grid place-items-center overflow-hidden"
        >
          <div data-s="board" className="poster relative h-5/6">
            <div data-s="s-bg" className="poster-bg" />
            <div data-s="s-sun" className="poster-sun" />
            <div data-s="s-arch" className="poster-arch" />
            <div data-s="s-kicker" className="poster-kicker">
              Studio Lumen · 2027
            </div>
            <div data-s="s-title" className="poster-title origin-top-left font-display">
              Design
              <br />
              week
              <span data-s="sel" className="studio-sel">
                <i className="handle -top-1 -left-1" />
                <i className="handle -top-1 -right-1" />
                <i className="handle -bottom-1 -left-1" />
                <i className="handle -right-1 -bottom-1" />
              </span>
            </div>
            <div data-s="s-line" className="poster-line">
              Talks and open studios, 14 to 18 Feb
            </div>
            <div
              data-s="s-cta"
              className="poster-cta"
              style={{ background: "#e5482a", color: "#ffffff" }}
            >
              Get passes
            </div>
            <div data-s="wire" className="studio-wire" style={{ opacity: 0 }}>
              {WIRE.map((w) => (
                <span key={w} data-s={w} className={w} />
              ))}
            </div>
            <span data-s="marquee" className="studio-marquee" />
            <span data-s="pin" className="studio-pin">
              Tighter tracking on the kicker?
            </span>
          </div>
        </div>
        <div className="border-border border-l p-3 text-2xs max-md:hidden">
          <p className="font-medium text-fg-muted">Text</p>
          <p className="mt-2 flex h-7 items-center rounded-sm border border-border px-2 font-display text-sm">
            Instrument Serif
          </p>
          <p className="mt-1.5 flex h-7 items-center justify-between rounded-sm border border-border px-2 font-mono">
            <span className="text-fg-subtle">Size</span>
            <span data-s="size">120</span>
          </p>
          <p className="mt-4 font-medium text-fg-muted">Fill</p>
          <div className="mt-2 flex gap-1.5">
            {SWATCHES.map((c, i) => (
              <span
                key={c}
                data-s={`sw-${i}`}
                className="relative size-6 rounded-xs"
                style={{ background: c }}
              >
                {i === 2 && (
                  <span
                    data-s="sw-ring"
                    className="absolute -inset-1 rounded-sm border border-fg"
                  />
                )}
              </span>
            ))}
          </div>
          <p className="mt-4 font-medium text-fg-muted">Layers</p>
          <ul className="mt-1.5 space-y-0.5 text-fg-muted">
            {["Button", "Dates", "Headline", "Kicker", "Ring", "Sun", "Background"].map((l) => (
              <li key={l} className="flex h-5 items-center">
                {l}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <span data-s="agent" className="pointer-events-none absolute top-0 left-0 z-10">
        <Pointer label="Agent" agent />
      </span>
      <span data-s="you" className="pointer-events-none absolute top-0 left-0 z-10">
        <Pointer label="You" />
      </span>
    </div>
  );
}
