"use client";

import { cn } from "@arture/ui";
import { ArrowUp, Check, FolderOpen, Play, Sheet, Sparkles, Ungroup } from "lucide-react";
import type { AnimationSequence } from "motion/react";
import { hand, t0, useLoop } from "./loop";
import { Pointer } from "./pointer";

const ASK = "Make an Instagram post, a story and a banner from this";
const STEPS = ["Read 7 layers", "Planned 3 formats", "Applied 21 changes"];
const OUTS = [
  { label: "Post", cls: "aspect-square w-16" },
  { label: "Story", cls: "aspect-9/16 w-10" },
  { label: "Banner", cls: "aspect-3/1 w-24" },
];

// chat with the agent: you ask, it shows its steps, the formats appear, you accept
export function AssistantDemo() {
  const scope = useLoop(({ q, point, go, press, w, h }) => {
    const input = q("ask");
    const type = (v: number) => {
      if (input) input.textContent = ASK.slice(0, Math.round(v));
    };
    return [
      ["[data-s=you]", { x: w * 0.3, y: h * 1.05, opacity: 0, scale: 1 }, t0],
      ["[data-s=u-msg]", { opacity: 0, y: 8 }, t0],
      ["[data-s=a-msg]", { opacity: 0, y: 8 }, t0],
      ["[data-s=accepted]", { opacity: 0 }, t0],
      ...STEPS.flatMap(
        (_, i): AnimationSequence => [
          [`[data-s=step-${i}]`, { opacity: 0, x: -6 }, t0],
          [`[data-s=check-${i}]`, { scale: 0 }, t0],
        ],
      ),
      ...OUTS.map((_, i): AnimationSequence[number] => [
        `[data-s=out-${i}]`,
        { opacity: 0, y: 10 },
        t0,
      ]),
      [type, [0, 0], t0],
      [type, [0, ASK.length], { duration: 1.6, ease: "linear", at: 0.4 }],
      ["[data-s=you]", { opacity: [0, 1] }, { duration: 0.2, at: 0.9 }],
      ...go("you", point("send"), 0.8, 0.9),
      ...press("you"),
      [type, [ASK.length, 0], { duration: 0.01 }],
      ["[data-s=u-msg]", { opacity: [0, 1], y: [8, 0] }, { duration: 0.35, ease: hand, at: "<" }],
      ["[data-s=you]", { opacity: [1, 0] }, { duration: 0.3, at: "+0.1" }],
      ...STEPS.flatMap(
        (_, i): AnimationSequence => [
          [`[data-s=step-${i}]`, { opacity: [0, 1], x: [-6, 0] }, { duration: 0.3, at: "+0.25" }],
          [
            `[data-s=check-${i}]`,
            { scale: [0, 1] },
            { type: "spring", stiffness: 500, damping: 26, at: "+0.45" },
          ],
          [
            `[data-s=out-${i}]`,
            { opacity: [0, 1], y: [10, 0] },
            { duration: 0.45, ease: hand, at: "<" },
          ],
        ],
      ),
      [
        "[data-s=a-msg]",
        { opacity: [0, 1], y: [8, 0] },
        { duration: 0.35, ease: hand, at: "+0.2" },
      ],
      ["[data-s=you]", { opacity: [0, 1] }, { duration: 0.2 }],
      ...go("you", point("accept"), 0.8, "<"),
      ...press("you"),
      ["[data-s=accepted]", { opacity: [0, 1] }, { duration: 0.2, at: "<" }],
      ["[data-s=you]", { opacity: [1, 1] }, { duration: 2.2 }],
    ];
  });

  return (
    <div ref={scope} className="demo grid h-full grid-cols-5">
      <div className="col-span-3 flex flex-col border-border border-r">
        <div className="flex h-9 items-center gap-1.5 border-border border-b px-3 font-medium">
          <Sparkles size={13} strokeWidth={1.5} absoluteStrokeWidth className="text-brand" /> Agent
        </div>
        <div className="flex flex-1 flex-col gap-3 p-3">
          <p data-s="u-msg" className="ml-8 self-end bg-fg px-2.5 py-1.5 text-bg">
            {ASK}
          </p>
          <ul className="space-y-1.5 text-fg-muted">
            {STEPS.map((s, i) => (
              <li key={s} data-s={`step-${i}`} className="flex items-center gap-2">
                <span
                  data-s={`check-${i}`}
                  className="grid size-3.5 place-items-center bg-success text-white"
                >
                  <Check size={10} strokeWidth={2} absoluteStrokeWidth />
                </span>
                {s}
              </li>
            ))}
          </ul>
          <div data-s="a-msg" className="border border-border bg-surface-raised p-2.5">
            <p>Three sizes, same brand. Review them or take them all.</p>
            <div className="mt-2 flex items-center gap-1.5">
              <span data-s="accept" className="bg-accent px-2 py-1 font-medium text-accent-fg">
                Accept all
              </span>
              <span className="border border-border-strong px-2 py-1">Review</span>
              <span data-s="accepted" className="ml-auto text-success-text">
                Applied
              </span>
            </div>
          </div>
        </div>
        <div className="m-3 mt-0 flex h-9 items-center gap-2 border border-border-strong bg-surface-raised pr-1 pl-2.5">
          <span data-s="ask" className="caret flex-1 truncate text-fg-muted" />
          <span data-s="send" className="grid size-7 place-items-center bg-accent text-accent-fg">
            <ArrowUp size={14} strokeWidth={1.5} absoluteStrokeWidth />
          </span>
        </div>
      </div>
      <div className="col-span-2 flex flex-col items-center justify-center gap-4 bg-canvas p-3">
        {OUTS.map((o, i) => (
          <figure key={o.label} data-s={`out-${i}`} className="flex flex-col items-center gap-1">
            <div className={cn("sheet mini", o.cls)}>
              <span className="mini-sun" />
            </div>
            <figcaption className="font-mono text-2xs text-fg-subtle">{o.label}</figcaption>
          </figure>
        ))}
      </div>
      <span data-s="you" className="pointer-events-none absolute top-0 left-0 z-10">
        <Pointer label="You" />
      </span>
    </div>
  );
}

const NODES = [
  { icon: Sheet, kind: "Trigger", name: "Row added to Products", pos: ["4%", "12%"] },
  { icon: Sparkles, kind: "Agent", name: "Draft a launch post", pos: ["27%", "58%"] },
  { icon: Ungroup, kind: "Resize", name: "Post, story, banner", pos: ["52%", "12%"] },
  { icon: FolderOpen, kind: "Save", name: "Brand / Launches", pos: ["75%", "58%"] },
];

// automation: run a flow, a token travels the edges and each step completes
export function FlowDemo() {
  const scope = useLoop(({ q, point, go, press, w, h }) => {
    const root = q("canvas");
    const box = root?.getBoundingClientRect();
    const paths: string[] = [];
    // elbow curves: leave from the bottom or top centre, turn, enter the next node's left side
    for (let i = 0; i < NODES.length - 1; i++) {
      const a = q(`node-${i}`)?.getBoundingClientRect();
      const b = q(`node-${i + 1}`)?.getBoundingClientRect();
      if (!a || !b || !box) continue;
      const x1 = a.left + a.width / 2 - box.left;
      const y1 = (b.top > a.top ? a.bottom : a.top) - box.top;
      const x2 = b.left - box.left;
      const y2 = b.top + b.height / 2 - box.top;
      paths.push(`M${x1} ${y1} C${x1} ${y2}, ${x1} ${y2}, ${x2} ${y2}`);
    }
    paths.forEach((d, i) => {
      q(`edge-${i}`)?.setAttribute("d", d);
      q(`live-${i}`)?.setAttribute("d", d);
    });
    return [
      ["[data-s=you]", { x: w * 0.85, y: h * 1.05, opacity: 0, scale: 1 }, t0],
      ["[data-s=token]", { opacity: 0 }, t0],
      ["[data-s=status]", { opacity: 0 }, t0],
      ...NODES.map((_, i): AnimationSequence[number] => [
        `[data-s=node-${i}]`,
        { borderColor: "var(--border)" },
        t0,
      ]),
      ...paths.map((_, i): AnimationSequence[number] => [
        `[data-s=live-${i}]`,
        { strokeDashoffset: 1 },
        t0,
      ]),
      ["[data-s=you]", { opacity: [0, 1] }, { duration: 0.2, at: 0.3 }],
      ...go("you", point("run"), 0.9, 0.3),
      ...press("you"),
      ["[data-s=you]", { opacity: [1, 0] }, { duration: 0.3, at: "+0.2" }],
      [
        "[data-s=node-0]",
        { borderColor: ["var(--border)", "var(--brand)"] },
        { duration: 0.2, at: "<" },
      ],
      ...paths.flatMap(
        (d, i): AnimationSequence => [
          ["[data-s=token]", { offsetPath: `path("${d}")`, opacity: 1 }, { duration: 0.01 }],
          ["[data-s=token]", { offsetDistance: ["0%", "100%"] }, { duration: 0.8, ease: hand }],
          [
            `[data-s=live-${i}]`,
            { strokeDashoffset: [1, 0] },
            { duration: 0.8, ease: hand, at: "<" },
          ],
          [
            `[data-s=node-${i + 1}]`,
            { borderColor: ["var(--border)", "var(--brand)"] },
            { duration: 0.2 },
          ],
        ],
      ),
      ["[data-s=token]", { opacity: [1, 0] }, { duration: 0.2 }],
      ["[data-s=status]", { opacity: [0, 1] }, { duration: 0.3, at: "<" }],
      ["[data-s=status]", { opacity: [1, 1] }, { duration: 2.4 }],
    ];
  });

  return (
    <div ref={scope} className="demo flex h-full flex-col">
      <div className="flex h-9 items-center gap-2 border-border border-b px-3">
        <span className="font-medium">Launch kit</span>
        <span className="text-fg-subtle">Flow</span>
        <span data-s="status" className="ml-auto flex items-center gap-1 text-success-text">
          <Check size={12} strokeWidth={2} absoluteStrokeWidth /> 3 files saved
        </span>
        <span data-s="run" className="flex items-center gap-1 bg-fg px-2 py-1 font-medium text-bg">
          <Play size={11} strokeWidth={1.5} absoluteStrokeWidth /> Run
        </span>
      </div>
      <div data-s="canvas" className="demo-canvas relative flex-1">
        <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
          {NODES.slice(1).map((n, i) => (
            <g key={n.name}>
              <path data-s={`edge-${i}`} className="flow-edge" />
              <path
                data-s={`live-${i}`}
                className="flow-edge-live"
                pathLength={1}
                strokeDasharray="1"
              />
            </g>
          ))}
        </svg>
        {NODES.map((n, i) => (
          <div
            key={n.name}
            data-s={`node-${i}`}
            style={{ left: n.pos[0], top: n.pos[1] }}
            className="flow-node border border-brand bg-surface-raised p-2"
          >
            <p className="flex items-center gap-1 font-mono text-2xs text-fg-subtle uppercase">
              <n.icon size={11} strokeWidth={1.5} absoluteStrokeWidth /> {n.kind}
            </p>
            <p className="mt-1 truncate">{n.name}</p>
          </div>
        ))}
        <span data-s="token" className="flow-token" style={{ opacity: 0 }} />
      </div>
      <span data-s="you" className="pointer-events-none absolute top-0 left-0 z-10">
        <Pointer label="You" />
      </span>
    </div>
  );
}
