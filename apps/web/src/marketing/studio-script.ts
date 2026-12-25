import type { Mood } from "@arture/ui/agent";
import { PARTS, type Part, RED } from "./jazz";
import type { Stage } from "./script";

export const STEPS = [
  { name: "Set up the page", meta: "1080 × 1350" },
  { name: "Draw the double bass", meta: "6 shapes" },
  { name: "Set the type", meta: "2 fonts" },
  { name: "Add venue and date", meta: "3 lines" },
  { name: "Check the picture", meta: "1 fix" },
];
export const TEAL = "#35c4b0";
export const SWATCHES = [RED, TEAL, "#ffbb50", "#ff8fa8"];
export const TOOLS = ["move", "frame", "pen", "text", "photo"] as const;
export type Tool = (typeof TOOLS)[number];

// what the panels around the canvas show; the canvas itself is moved directly
export type View = {
  mood: Mood;
  say: string;
  step: number;
  tool: Tool;
  layers: number;
  picked: Part | null;
};
export const DONE: View = {
  mood: "happy",
  say: "Done, 11 layers to edit",
  step: STEPS.length,
  tool: "move",
  layers: PARTS.length,
  picked: "bass",
};

const count = (id: Part) => PARTS.findIndex((p) => p.id === id) + 1;

export async function draw(s: Stage, show: (v: Partial<View>) => void) {
  const tool = async (t: Tool, who = "agent") => {
    if (s.shows(`tool-${t}`)) await s.click(who, `tool-${t}`);
    show({ tool: t });
  };
  const words = ["late", "jazz", "session", "fact-0", "fact-1", "fact-2"].map((id) => {
    const text = s.el(id)?.dataset.text ?? "";
    return { id, text };
  });
  const type = (i: number, speed: number) => s.type(words[i]!.id, words[i]!.text, speed);
  const parts = ["bass", "neck", "hole", "bridge", "tail"].map((id) => s.el(id)!);

  // an empty canvas
  await s.to("sheet", { opacity: 0 }, { duration: 0.4 });
  s.frame("mark", "sheet", 0);
  s.set("mark", { opacity: 0, scaleX: 0, scaleY: 0 });
  s.set("flood", { clipPath: "circle(0% at 30% 20%)" });
  s.set(s.el("ink")!, { opacity: 0 });
  s.set(parts, { opacity: 0 });
  s.set("bass", { fill: RED });
  s.set("bass-line", { opacity: 0, strokeDashoffset: 1 });
  s.set(s.all("string-"), { strokeDashoffset: 1 });
  s.set([s.el("jazz")!, s.el("jazz-box")!], { x: 34 });
  s.set(
    ["guide", "scan", "pick", "bar", "you", "agent"].map((id) => s.el(id)!),
    { opacity: 0 },
  );
  for (const w of words) s.el(w.id)!.textContent = "";
  s.set("you", { x: s.box("canvas").x + s.box("canvas").w * 0.92, y: s.root.offsetHeight * 0.94 });
  s.set("agent", s.spot("canvas", 0.12, 0.2));
  show({
    mood: "thinking",
    say: "Planning the poster",
    step: 0,
    tool: "move",
    layers: 0,
    picked: null,
  });
  await s.wait(0.9);

  // the page follows the cursor's drag
  show({ mood: "working", say: "Setting up the page" });
  await s.to("agent", { opacity: 1 }, { duration: 0.2 });
  await tool("frame");
  await s.click("agent", "sheet", 0, 0);
  await Promise.all([
    s.to("mark", { opacity: 1 }, { duration: 0.1 }),
    s.to("mark", { scaleX: 1, scaleY: 1 }, { duration: 0.8 }),
    s.to("agent", s.spot("sheet", 1, 1), { duration: 0.8 }),
  ]);
  await s.to("sheet", { opacity: 1 }, { duration: 0.2 });
  await s.click("agent", "sheet", 0.3, 0.2);
  await s.to("flood", { clipPath: "circle(150% at 30% 20%)" }, { duration: 0.6 });
  s.set(s.el("ink")!, { opacity: 1 });
  s.set("mark", { opacity: 0 });
  show({ layers: 1, step: 1, say: "Drawing the double bass" });

  // drawn with the pen, then filled
  await tool("pen");
  await s.trace("agent", "bass-line", 2.4);
  await Promise.all([
    s.to("bass", { opacity: 1 }, { duration: 0.35 }),
    s.to("bass-line", { opacity: 0 }, { duration: 0.5 }),
  ]);
  show({ layers: count("bass") });
  for (const id of ["neck", "hole", "bridge", "tail"] as const) {
    await s.click("agent", id, 0.5, id === "neck" ? 0.7 : 0.5);
    await s.to(id, { opacity: 1 }, { duration: 0.2 });
    show({ layers: count(id) });
  }
  await Promise.all([
    s.trace("agent", "string-0", 0.8),
    ...[1, 2, 3].map(async (i) => {
      await s.wait(0.5 + i * 0.12);
      await s.to(`string-${i}`, { strokeDashoffset: 0 }, { duration: 0.7 });
    }),
  ]);
  show({ layers: count("strings"), step: 2, say: "Setting the type" });

  await tool("text");
  await s.click("agent", s.spot("sheet", 0.055, 0.1));
  await type(0, 20);
  show({ layers: count("late") });
  await s.click("agent", s.spot("sheet", 0.055, 0.36));
  await type(1, 9);
  show({ layers: count("jazz") });
  await s.click("agent", s.spot("sheet", 0.06, 0.51));
  await type(2, 14);
  show({ layers: count("session"), step: 3, say: "Adding venue and date" });

  await s.click("agent", s.spot("sheet", 0.06, 0.66));
  for (const i of [3, 4, 5]) await type(i, 40);
  show({ layers: PARTS.length, step: 4, mood: "looking", say: "Looking at the poster" });

  // it looks at the picture, finds the headline off the margin and moves it back
  await s.to("agent", { opacity: 0 }, { duration: 0.2 });
  s.set("scan", { top: "0%", opacity: 1 });
  await s.to("scan", { top: "100%" }, { duration: 1.3 });
  s.set("scan", { opacity: 0 });
  show({ mood: "working", say: "Moving the headline in line", picked: "jazz" });
  s.frame("pick", "jazz-box");
  s.set("pick", { opacity: 1 });
  await s.to("agent", { opacity: 1 }, { duration: 0.15 });
  await s.click("agent", "jazz-box", 0.3, 0.6);
  await s.to("guide", { opacity: 1 }, { duration: 0.15 });
  const nudge = (34 / 1080) * s.box("sheet").w;
  const from = s.spot("agent", 0, 0);
  await Promise.all([
    s.to([s.el("jazz")!, s.el("jazz-box")!], { x: 0 }, { duration: 0.5 }),
    s.to("pick", { x: -nudge }, { duration: 0.5 }),
    s.to("agent", { x: from.x - nudge }, { duration: 0.5 }),
  ]);
  await s.wait(0.35);
  s.set(
    ["guide", "pick"].map((id) => s.el(id)!),
    { opacity: 0 },
  );
  s.set("pick", { x: 0 });
  show({ mood: "happy", say: "Done, 11 layers to edit", step: 5, picked: null, tool: "move" });
  await s.to("agent", { opacity: 0 }, { duration: 0.3 });

  // then it is yours: pick the bass, change its colour
  await s.to("you", { opacity: 1 }, { duration: 0.2 });
  await s.click("you", "bass", 0.55, 0.72);
  s.frame("pick", "bass");
  s.set("pick", { opacity: 1 });
  show({ picked: "bass", mood: "idle" });
  await s.to("bar", { opacity: [0, 1], y: [6, 0] }, { duration: 0.2 });
  await s.wait(0.2);
  await s.click("you", "swatch-1");
  await s.to("bass", { fill: TEAL }, { duration: 0.25 });
  await s.wait(1);
  await s.click("you", "swatch-0");
  await s.to("bass", { fill: RED }, { duration: 0.25 });
  await s.to("you", { opacity: 0 }, { duration: 0.3 });
  await s.wait(2.2);
}
