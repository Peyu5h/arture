"use client";

import { Pointer } from "./pointer";
import { type Stage, useScript } from "./script";
import {
  type Box,
  boxPath,
  drumPath,
  hatch,
  headPath,
  ovalPath,
  pen,
  type Way,
  wayPath,
} from "./sketch";

const SHAPE = { box: boxPath, drum: drumPath, oval: ovalPath };
type Node = { name: string[]; kind: keyof typeof SHAPE; tone: string };
type Edge = { a: number; b: number; step: number };

// what happens after one tap, as a system design
const NODES: Node[] = [
  { name: ["Phone app"], kind: "box", tone: "var(--sketch-blue)" },
  { name: ["Checkout"], kind: "box", tone: "var(--sketch-amber)" },
  { name: ["Payments"], kind: "box", tone: "var(--sketch-green)" },
  { name: ["Bank"], kind: "oval", tone: "none" },
  { name: ["Orders"], kind: "drum", tone: "var(--sketch-amber)" },
  { name: ["Queue"], kind: "box", tone: "var(--sketch-rose)" },
  { name: ["Receipt", "email"], kind: "box", tone: "var(--sketch-blue)" },
  { name: ["Warehouse"], kind: "box", tone: "var(--sketch-blue)" },
];
const EDGES: Edge[] = [
  { a: 0, b: 1, step: 0 },
  { a: 1, b: 2, step: 1 },
  { a: 2, b: 3, step: 1 },
  { a: 1, b: 4, step: 2 },
  { a: 4, b: 5, step: 3 },
  { a: 5, b: 6, step: 3 },
  { a: 5, b: 7, step: 3 },
];
const SAYS = [
  "One order, sent only once.",
  "The bank says yes first.",
  "Saved, so it cannot get lost.",
  "The rest follows in its own time.",
];
// w is the wide drawing, t the tall one for phones
type Id = "w" | "t";
const TITLE: Record<Id, string> = { w: "What happens when you tap Buy", t: "You tap Buy" };

type Layout = {
  size: [number, number];
  boxes: Box[];
  ways: Way[];
  // where the number of each step stands
  marks: [number, number][];
  title: [number, number];
  say: [number, number];
};
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const WIDE: Layout = {
  size: [820, 340],
  boxes: [
    box(28, 122, 118, 64),
    box(222, 122, 118, 64),
    box(430, 34, 118, 60),
    box(654, 34, 110, 60),
    box(430, 124, 118, 72),
    box(430, 236, 118, 56),
    box(654, 152, 118, 60),
    box(654, 250, 118, 56),
  ],
  ways: [
    [152, 154, 184, 150, 216, 154],
    [300, 116, 340, 58, 424, 62],
    [554, 64, 600, 58, 648, 64],
    [346, 154, 386, 158, 424, 158],
    [488, 202, 492, 216, 488, 230],
    [554, 256, 606, 236, 648, 194],
    [554, 270, 600, 278, 648, 278],
  ],
  marks: [
    [184, 136],
    [336, 82],
    [386, 140],
    [508, 217],
  ],
  title: [28, 46],
  say: [28, 270],
};
const TALL: Layout = {
  size: [360, 480],
  boxes: [
    box(16, 74, 104, 52),
    box(16, 178, 104, 52),
    box(218, 74, 112, 52),
    box(222, 6, 104, 44),
    box(218, 172, 112, 62),
    box(218, 286, 112, 48),
    box(16, 276, 104, 54),
    box(16, 356, 104, 48),
  ],
  ways: [
    [68, 132, 72, 152, 68, 172],
    [126, 190, 170, 160, 212, 112],
    [274, 68, 278, 62, 274, 55],
    [126, 206, 170, 210, 212, 206],
    [274, 240, 278, 260, 274, 280],
    [212, 306, 170, 298, 126, 302],
    [212, 322, 170, 372, 126, 380],
  ],
  marks: [
    [88, 152],
    [160, 142],
    [170, 226],
    [294, 262],
  ],
  title: [16, 40],
  say: [16, 444],
};

function Sketch({ id, at, className }: { id: Id; at: Layout; className: string }) {
  return (
    <svg
      data-s={id}
      viewBox={`0 0 ${at.size.join(" ")}`}
      aria-hidden
      className={`sketch ${className}`}
    >
      <text data-s={`${id}-title`} x={at.title[0]} y={at.title[1]} fontSize="21">
        {TITLE[id]}
      </text>
      {NODES.map((node, i) => {
        const b = at.boxes[i]!;
        const draw = SHAPE[node.kind];
        const mid = b.y + b.h / 2 + (node.kind === "drum" ? 12 : 5);
        return (
          <g key={node.name[0]} data-s={`${id}-node-${i}`}>
            {node.tone !== "none" && (
              <path
                data-s={`${id}-tone-${i}`}
                d={hatch(
                  node.kind === "drum" ? { ...b, y: b.y + 16, h: b.h - 22 } : b,
                  pen(i + 40),
                )}
                stroke={node.tone}
                strokeWidth="1.6"
              />
            )}
            {[0, 1].map((k) => (
              <path
                key={k}
                data-s={`${id}-line-${i}-${k}`}
                d={draw(b, pen(i * 7 + k + 1))}
                pathLength={1}
                strokeDasharray="1"
              />
            ))}
            {node.name.map((l, k) => (
              <text
                key={l}
                data-s={`${id}-name-${i}-${k}`}
                x={b.x + b.w / 2}
                y={mid + (k - (node.name.length - 1) / 2) * 19}
                textAnchor="middle"
                fontSize="17"
                className="sketch-name"
              >
                {l}
              </text>
            ))}
          </g>
        );
      })}
      {EDGES.map((e, i) => (
        <g key={`${e.a}-${e.b}`}>
          <path
            data-s={`${id}-way-${i}`}
            d={wayPath(at.ways[i]!, pen(i + 90))}
            pathLength={1}
            strokeDasharray="1"
          />
          <path data-s={`${id}-head-${i}`} d={headPath(at.ways[i]!, pen(i + 120))} />
        </g>
      ))}
      {at.marks.map(([x, y], i) => (
        <text
          // biome-ignore lint/suspicious/noArrayIndexKey: the four steps
          key={i}
          data-s={`${id}-mark-${i}`}
          x={x}
          y={y}
          textAnchor="middle"
          fontSize="17"
          className="sketch-mark"
        >
          {i + 1}
        </text>
      ))}
      <circle data-s={`${id}-token`} r="6" className="sketch-token" style={{ opacity: 0 }} />
      <text x={at.say[0]} y={at.say[1]} fontSize="16" className="sketch-say">
        <tspan data-s={`${id}-count`} className="sketch-mark">
          4
        </tspan>
        <tspan data-s={`${id}-say`} dx="8">
          {SAYS[3]}
        </tspan>
      </text>
    </svg>
  );
}

async function explain(s: Stage) {
  const id = s.shows("w") ? "w" : "t";
  const all = (part: string) => s.all(`${id}-${part}`);
  const title = s.el(`${id}-title`)!;
  const [says, token] = [s.el(`${id}-say`)!, s.el(`${id}-token`)!];
  const say = (i: number) => {
    s.el(`${id}-count`)!.textContent = `${i + 1}`;
    says.textContent = SAYS[i]!;
  };

  await s.to(id, { opacity: 0 }, { duration: 0.3 });
  title.textContent = "";
  says.textContent = "";
  s.el(`${id}-count`)!.textContent = "";
  s.set([...all("line-"), ...all("way-")], { strokeDashoffset: 1 });
  s.set([...all("tone-")], { clipPath: "inset(0 100% 0 0)" });
  s.set([...all("name-"), ...all("head-"), ...all("mark-")], { opacity: 0 });
  s.set(id, { opacity: 1 });
  s.set("agent", s.spot(id, 0.1, 0.2));
  await s.to("agent", { opacity: 1 }, { duration: 0.2 });
  await s.type(`${id}-title`, TITLE[id], 34);

  // it draws what it talks about: a box, then the arrow to the next one
  for (const i of NODES.keys()) {
    await s.go("agent", `${id}-node-${i}`, 0.92, 0.9, 0.3);
    await Promise.all([
      s.to(`${id}-line-${i}-0`, { strokeDashoffset: 0 }, { duration: 0.4 }),
      s.to(`${id}-line-${i}-1`, { strokeDashoffset: 0 }, { duration: 0.55 }),
      s.to(`${id}-tone-${i}`, { clipPath: "inset(0 0% 0 0)" }, { duration: 0.5 }),
      s.to(all(`name-${i}`), { opacity: 1 }, { duration: 0.3 }),
    ]);
    for (const [k, e] of EDGES.entries()) {
      if (e.b !== i) continue;
      await s.to(`${id}-way-${k}`, { strokeDashoffset: 0 }, { duration: 0.25 });
      s.set(`${id}-head-${k}`, { opacity: 1 });
      s.set(`${id}-mark-${e.step}`, { opacity: 1 });
    }
  }
  await s.to("agent", { opacity: 0 }, { duration: 0.25 });

  // then one order goes through it
  const run = async (k: number) => {
    const way = s.el(`${id}-way-${k}`) as unknown as SVGPathElement;
    const far = way.getTotalLength();
    await s.count(0, 1, 0.75, (v) => {
      const p = way.getPointAtLength(far * v);
      token.setAttribute("cx", `${p.x}`);
      token.setAttribute("cy", `${p.y}`);
    });
  };
  for (const step of SAYS.keys()) {
    say(step);
    for (const [k, e] of EDGES.entries()) {
      if (e.step !== step) continue;
      s.set(token, { opacity: 1 });
      await run(k);
      s.set(token, { opacity: 0 });
      await s.to(`${id}-node-${e.b}`, { scale: [1, 1.05, 1] }, { duration: 0.3 });
    }
    await s.wait(0.9);
  }
  await s.wait(2);
}

// a system design, drawn and explained the way someone would at a whiteboard
export function FlowDemo() {
  const root = useScript(explain, { speed: 1.2 });
  return (
    <div ref={root} className="demo sketch-room h-full">
      <Sketch id="w" at={WIDE} className="max-md:hidden" />
      <Sketch id="t" at={TALL} className="md:hidden" />
      <span data-s="agent" className="studio-cursor" style={{ opacity: 0 }}>
        <Pointer label="Arture" agent />
      </span>
    </div>
  );
}
