import type { Mood } from "@arture/ui/agent";
import { DAY, NIGHT, PARTS, type Part } from "./loop-poster";
import type { Stage } from "./script";

export const STEPS = [
  "Set up the page",
  "Stack the name",
  "Cut out the shoe",
  "Hang it on the O",
  "Lift the light",
  "Set the line and date",
  "Check the picture",
];
export const SWATCHES = [DAY, NIGHT];
export const TOOLS = ["move", "frame", "text", "photo"] as const;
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
  say: `Done, ${PARTS.length} layers to edit`,
  step: STEPS.length,
  tool: "move",
  layers: PARTS.length,
  picked: "shoe",
};
// how far the exposure slider stands, from none to all of it
export const LIGHT = 0.68;

const count = (id: Part) => PARTS.findIndex((p) => p.id === id) + 1;

export async function draw(s: Stage, show: (v: Partial<View>) => void) {
  const sheet = s.el("sheet")!;
  const tool = async (t: Tool) => {
    if (s.shows(`tool-${t}`)) await s.click("agent", `tool-${t}`);
    show({ tool: t });
  };
  const light = (v: number) => {
    sheet.style.setProperty("--light", `${0.62 + 0.38 * (v / LIGHT)}`);
    const knob = s.el("knob");
    const bar = s.el("knob-bar");
    if (knob) knob.style.left = `${v * 100}%`;
    if (bar) bar.style.width = `${v * 100}%`;
  };

  // an empty canvas, for no longer than it takes to look at it
  await s.to("sheet", { opacity: 0 }, { duration: 0.35 });
  s.frame("mark", "sheet", 0);
  s.set("mark", { opacity: 0, scaleX: 0, scaleY: 0 });
  s.set("ground", { clipPath: "circle(0% at 30% 20%)", background: DAY });
  sheet.removeAttribute("data-night");
  s.hide("lo", "p", "o", "shade", "heel", "shoe", "photo", "tag", "date");
  s.hide("guide", "scan", "pick", "turned", "bar", "you", "agent");
  s.set([s.el("tag")!, s.el("tag-box")!], { x: 26 });
  s.set("backdrop", { clipPath: "inset(0 0 0 0)" });
  s.set("you", { x: s.box("canvas").x + s.box("canvas").w * 0.92, y: s.root.offsetHeight * 0.94 });
  s.set("agent", s.spot("canvas", 0.12, 0.2));
  show({
    mood: "working",
    say: "Setting up the page",
    step: 0,
    tool: "frame",
    layers: 0,
    picked: null,
  });

  // the page follows the cursor's drag
  await s.to("agent", { opacity: 1 }, { duration: 0.15 });
  await s.click("agent", "sheet", 0, 0);
  await Promise.all([
    s.to("mark", { opacity: 1 }, { duration: 0.1 }),
    s.to("mark", { scaleX: 1, scaleY: 1 }, { duration: 0.65 }),
    s.to("agent", s.spot("sheet", 1, 1), { duration: 0.65 }),
  ]);
  await s.to("sheet", { opacity: 1 }, { duration: 0.15 });
  await s.click("agent", "sheet", 0.3, 0.2);
  show({ layers: 1, picked: "ground" });
  await s.to("ground", { clipPath: "circle(150% at 30% 20%)" }, { duration: 0.5 });
  s.hide("mark");

  show({ step: 1, say: "Stacking the name" });
  await tool("text");
  for (const id of ["lo", "o", "p"] as const) {
    await s.click("agent", id, 0.2, 0.7);
    show({ layers: id === "lo" ? count("lo") : count("o"), picked: id });
    await s.to(id, { opacity: [0, 1], y: [90, 0] }, { duration: 0.45, ease: "easeOut" });
  }

  // a photo comes in with its background, and loses it
  show({ step: 2, say: "Taking the background off", mood: "looking" });
  await tool("photo");
  s.set("photo", { rotate: 0, scale: 0.72, x: 0, y: 0 });
  await s.click("agent", "sheet", 0.5, 0.45);
  await s.to("photo", { opacity: [0, 1], scale: [0.6, 0.72] }, { duration: 0.35 });
  await s.wait(0.25);
  await Promise.all([
    s.go("agent", s.spot("backdrop", 1, 0.5), 0, 0, 0.9),
    s.to("backdrop", { clipPath: "inset(0 0 0 100%)" }, { duration: 1 }),
  ]);
  s.set("tag", { opacity: 0 });

  show({ step: 3, say: "Hanging it on the O", mood: "working" });
  await s.click("agent", "photo", 0.5, 0.5);
  await Promise.all([
    s.to("photo", { rotate: -40, scale: 1 }, { duration: 0.8 }),
    s.go("agent", s.spot("sheet", 0.62, 0.36), 0, 0, 0.8),
  ]);
  // the heel slips behind the letter
  light(0.18);
  s.set("heel", { opacity: 1 });
  s.set("shoe", { opacity: 1 });
  await Promise.all([
    s.to("photo", { opacity: 0 }, { duration: 0.3 }),
    s.to("shade", { opacity: 0.4 }, { duration: 0.4 }),
  ]);
  show({ layers: count("shoe"), picked: "shoe", step: 4, say: "Lifting the light" });
  await s.to("turned", { opacity: 1 }, { duration: 0.15 });
  await s.wait(0.05);
  light(0.18);
  if (s.shows("knob")) {
    await s.click("agent", "knob", 0.5, 0.5);
    const track = s.box("knob-track");
    void s
      .to("agent", { x: track.x + track.w * LIGHT }, { duration: 0.8, ease: "linear" })
      .catch(() => {});
  }
  await s.count(0.18, LIGHT, 0.8, light);
  await s.wait(0.2);
  s.hide("turned");

  show({ step: 5, say: "Setting the line and the date" });
  await tool("text");
  await s.click("agent", "tag-box", 0.02, 0.6);
  show({ layers: count("tag"), picked: "tag" });
  s.set("tag", { opacity: 1 });
  await s.type("tag", s.el("tag")?.dataset.text ?? "", 34);
  show({ layers: count("date"), picked: "date" });
  await s.come("date", 20);

  // it looks at the picture, finds the line off the margin and moves it back
  show({ step: 6, mood: "looking", say: "Looking at the poster" });
  await s.to("agent", { opacity: 0 }, { duration: 0.15 });
  await s.scan();
  show({ mood: "working", say: "Moving the line to the margin", picked: "tag" });
  s.frame("pick", "tag-box");
  s.set("pick", { opacity: 1, x: 0 });
  await s.to("agent", { opacity: 1 }, { duration: 0.15 });
  await s.click("agent", "tag-box", 0.3, 0.6);
  await s.to("guide", { opacity: 1 }, { duration: 0.15 });
  const nudge = (26 / 1080) * s.box("sheet").w;
  const from = s.spot("agent", 0, 0);
  await Promise.all([
    s.to([s.el("tag")!, s.el("tag-box")!], { x: 0 }, { duration: 0.45 }),
    s.to("pick", { x: -nudge }, { duration: 0.45 }),
    s.to("agent", { x: from.x - nudge }, { duration: 0.45 }),
  ]);
  await s.wait(0.3);
  s.hide("guide", "pick");
  show({ ...DONE, picked: null });
  await s.to("agent", { opacity: 0 }, { duration: 0.25 });

  // then it is yours: another colour turns the day edition into the night one
  await s.to("you", { opacity: 1 }, { duration: 0.2 });
  await s.click("you", "sheet", 0.72, 0.62);
  s.frame("pick", "sheet", 0);
  s.set("pick", { opacity: 1, x: 0 });
  show({ picked: "ground", mood: "idle", say: "Your turn" });
  await s.to("bar", { opacity: [0, 1], y: [6, 0] }, { duration: 0.2 });
  await s.click("you", "swatch-1");
  sheet.setAttribute("data-night", "");
  await s.to("ground", { background: NIGHT }, { duration: 0.5 });
  show({ say: "Night edition, one click", mood: "happy" });
  await s.wait(1.8);
  await s.click("you", "swatch-0");
  sheet.removeAttribute("data-night");
  await s.to("ground", { background: DAY }, { duration: 0.5 });
  s.hide("bar", "pick");
  await s.to("you", { opacity: 0 }, { duration: 0.25 });
  show({ picked: "shoe", say: DONE.say });
  await s.wait(2.6);
}
