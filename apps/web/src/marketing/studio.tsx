"use client";

import { cn } from "@arture/ui";
import { Circle, Frame, MousePointer2, PenTool, Square, Type } from "lucide-react";
import { type AnimationSequence, useAnimate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { Pointer } from "./pointer";

const TOOLS = [
  { id: "move", icon: MousePointer2 },
  { id: "frame", icon: Frame },
  { id: "rect", icon: Square },
  { id: "ellipse", icon: Circle },
  { id: "text", icon: Type },
  { id: "pen", icon: PenTool },
];
const SWATCHES = ["#7a1f3d", "#f7b733", "#e5482a", "#17160f"];
// wireframe blocks sit where the finished layers land
const WIRE = ["wire-sun", "wire-kicker", "wire-title", "wire-title2", "wire-line", "wire-cta"];
const LAYERS = ["s-bg", "s-sun", "s-arch", "s-kicker", "s-title", "s-line", "s-cta"];
const hand = [0.45, 0, 0.2, 1] as const;

// a looping, scripted editor: the agent drafts from a wireframe, then you restyle it.
// targets are measured each loop so cursors land on real elements at any size.
export function Studio({ className }: { className?: string }) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const inView = useInView(scope, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = scope.current;
    const ro = new ResizeObserver((es) => setWidth(Math.round(es[0]?.contentRect.width ?? 0)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [scope]);

  useEffect(() => {
    if (!inView || !width) return;
    const root = scope.current;
    const q = (s: string) => root.querySelector<HTMLElement>(`[data-s="${s}"]`);
    const end = () => {
      for (const l of LAYERS)
        animate(`[data-s="${l}"]`, { clipPath: "inset(-12% -12% -12% -12%)" }, { duration: 0 });
      animate("[data-s=wire]", { opacity: 0 }, { duration: 0 });
    };
    if (reduce) return end();

    const point = (s: string, fx = 0.5, fy = 0.5) => {
      const r = q(s)?.getBoundingClientRect();
      const o = root.getBoundingClientRect();
      if (!r) return { x: 0, y: 0 };
      return { x: r.left - o.left + r.width * fx, y: r.top - o.top + r.height * fy };
    };
    const canvasPoint = (p: { x: number; y: number }) => {
      const c = q("canvas")?.getBoundingClientRect();
      const o = root.getBoundingClientRect();
      return c ? `${p.x - (c.left - o.left)}px ${p.y - (c.top - o.top)}px` : "50% 50%";
    };
    // a human move: ease out of rest, overshoot a few px, settle; the dot grid follows
    const go = (
      who: string,
      p: { x: number; y: number },
      d = 0.8,
      at?: string,
    ): AnimationSequence => [
      [
        `[data-s=${who}]`,
        { x: [null, p.x + 5, p.x], y: [null, p.y + 4, p.y] },
        { duration: d, ease: hand, times: [0, 0.86, 1], ...(at ? { at } : {}) },
      ],
      ["[data-s=canvas]", { "--spot": canvasPoint(p) }, { duration: d, ease: hand, at: "<" }],
    ];
    const press = (who: string): AnimationSequence => [
      [`[data-s=${who}]`, { scale: 0.86 }, { duration: 0.1, at: "+0.12" }],
      [`[data-s=${who}]`, { scale: 1 }, { duration: 0.14 }],
    ];
    const tool = (id: string, at = "<"): AnimationSequence => [
      ["[data-s=tool-hi]", { y: (q(`tool-${id}`)?.offsetTop ?? 0) - 4 }, { duration: 0.25, at }],
    ];

    // every step states its start value, so the sequence restarts cleanly on each repeat
    const hidden = "inset(-12% 100% -12% -12%)";
    const shown = "inset(-12% -12% -12% -12%)";
    const lift = (q("board")?.offsetHeight ?? 400) * -0.05;
    const size = q("size");
    const setSize = (v: number) => {
      if (size) size.textContent = String(Math.round(v));
    };
    const o = root.getBoundingClientRect();
    const title = point("wire-title", 0.4, 1);
    const t0 = { duration: 0.01, at: 0 };
    const seq: AnimationSequence = [
      ["[data-s=you]", { x: o.width * 0.9, y: o.height * 0.95, opacity: 0, scale: 1 }, t0],
      ["[data-s=agent]", { x: o.width * 0.2, y: o.height * 0.05, opacity: 0, scale: 1 }, t0],
      ["[data-s=marquee]", { opacity: 0, scaleX: 0, scaleY: 0 }, t0],
      ["[data-s=wire]", { opacity: 1 }, t0],
      ["[data-s=sel]", { opacity: 0 }, t0],
      ["[data-s=sw-ring]", { opacity: 0 }, t0],
      ["[data-s=pin]", { opacity: 0, scale: 0.8 }, t0],
      ["[data-s=s-title]", { y: 0, scale: 1 }, t0],
      ["[data-s=s-cta]", { backgroundColor: "#f7b733", color: "#3b0d1f" }, t0],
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
      ...tool("move"),
      ...go("you", title, 0.9),
      ...press("you"),
      ["[data-s=sel]", { opacity: [0, 1] }, { duration: 0.12, at: "<" }],
      ["[data-s=s-title]", { y: [0, lift] }, { duration: 0.6, ease: hand }],
      ...go("you", { x: title.x, y: title.y + lift }, 0.6, "<"),
      ...tool("text", "+0.1"),
      ...go("you", point("size"), 0.8),
      ...press("you"),
      [setSize, [96, 120], { duration: 0.7 }],
      ["[data-s=s-title]", { scale: [1, 1.24] }, { duration: 0.7, ease: hand, at: "<" }],
      ...go("you", point("sw-2"), 0.7),
      ...press("you"),
      ["[data-s=sw-ring]", { opacity: [0, 1] }, { duration: 0.15, at: "<" }],
      [
        "[data-s=s-cta]",
        { backgroundColor: ["#f7b733", "#e5482a"], color: ["#3b0d1f", "#fff4d6"] },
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
    const run = animate(seq, { repeat: Number.POSITIVE_INFINITY });
    return () => run.stop();
  }, [inView, reduce, animate, scope, width]);

  return (
    <div ref={scope} className={cn("studio sheet relative overflow-hidden rounded-md", className)}>
      <div className="flex h-9 items-center gap-3 border-border border-b px-3 text-xs">
        <span className="font-medium">Diwali poster</span>
        <span className="text-fg-subtle">Bakery Lumen</span>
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
          <span data-s="tool-hi" className="absolute top-0 size-7 rounded-sm bg-accent" />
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
              Bakery Lumen
            </div>
            <div data-s="s-title" className="poster-title origin-top-left font-display">
              Festival
              <br />
              of sweets
              <span data-s="sel" className="studio-sel">
                <i className="handle -top-1 -left-1" />
                <i className="handle -top-1 -right-1" />
                <i className="handle -bottom-1 -left-1" />
                <i className="handle -right-1 -bottom-1" />
              </span>
            </div>
            <div data-s="s-line" className="poster-line">
              Every box 20 percent off this week
            </div>
            <div data-s="s-cta" className="poster-cta">
              Order now
            </div>
            <div data-s="wire" className="studio-wire">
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
            <span data-s="size">96</span>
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
            {["Button", "Offer", "Headline", "Kicker", "Arch", "Sun", "Background"].map((l) => (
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
