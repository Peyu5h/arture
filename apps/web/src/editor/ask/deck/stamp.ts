import { inkOn, type SlideBrief } from "@arture/ai-client";
import { contrast, type Engine } from "@arture/engine";
import { drawThumbnail } from "../../thumbnail";
import type { Issue } from "../look";
import { isNumber, numbered, SIZE } from "./slides";

const PX = 24;
const [W, H] = [520, 32];
// nothing is nearer to the end of a page
const EDGE = 52;
const PAD = 14;
const SAMPLE = "Example figures";
const hex = (n: number) => n.toString(16).padStart(2, "0");

// the box of the page number and of what stands beside it, in the margin of the deck
function place({ look }: SlideBrief) {
  const { margin, number } = look;
  const right = number.endsWith("right");
  const off = Math.max(EDGE, (margin - H) / 2);
  return {
    x: right ? SIZE.w - margin - W : margin,
    y: number.startsWith("top") ? off : SIZE.h - off - H,
    w: W,
    h: H,
    align: right ? "right" : "left",
  };
}

// the colours the page has there, without what we put on it
function behind(engine: Engine, page: string, side: "left" | "right", y: number, x: number) {
  const canvas = document.createElement("canvas");
  if (!drawThumbnail(engine, page, canvas, 480)) return ["#ffffff"];
  const k = 480 / SIZE.w;
  const from = side === "right" ? x + W - 60 : x;
  const [w, h] = [Math.ceil(60 * k), Math.ceil(H * k)];
  const { data } = canvas.getContext("2d")!.getImageData(from * k, y * k, w, h);
  return Array.from(
    { length: data.length / 4 },
    (_, i) => `#${hex(data[i * 4]!)}${hex(data[i * 4 + 1]!)}${hex(data[i * 4 + 2]!)}`,
  );
}

// how well a colour reads where it reads worst, but for a tenth of the place: a photo is dark in
// one spot and light in the next
export function worst(color: string, on: string[]) {
  const all = on.map((c) => contrast(color, c)).sort((a, b) => a - b);
  return all[Math.floor(all.length / 10)]!;
}

// puts the page number on a slide, over everything else and in a colour that can be read there,
// and says so where numbers are stand-ins. drawn by us, so all slides have the same one
export function stamp(engine: Engine, page: string, brief: SlideBrief, n: number) {
  const { slide, look, ground } = brief;
  const { store } = engine;
  const old = store
    .childIds(page)
    .filter((id) => isNumber(store.get(id)!) || store.get(id)!.name === SAMPLE);
  engine.transact(() => {
    for (const id of old) engine.removeNode(id);
  }, "ai");
  const ends = slide.kind === "cover" || slide.kind === "closing";
  if (!store.childIds(page).length || (ends && !slide.sample)) return;
  const at = place(brief);
  const on = behind(engine, page, at.align as "left" | "right", at.y, at.x);
  const inks = [inkOn(look, ground), inkOn(look, "ground"), "#ffffff", "#0b0b0b"];
  const clear = inks.find((c) => worst(c, on) >= 4.5);
  const best = [...inks].sort((a, b) => worst(b, on) - worst(a, on))[0]!;
  // nothing can be read on this photo: the number stands on a small plate of the deck's ground
  const plate = !clear && worst(best, on) < 3;
  const color = plate ? inkOn(look, "ground") : (clear ?? best);
  const run = { font: look.text, weight: 500, size: PX, color };
  const text = (name: string, words: string, x: number, more: object) =>
    engine.writeNode({
      type: "text",
      id: engine.newId(),
      parentId: page,
      index: engine.indexFor(page),
      name,
      x,
      y: at.y,
      w: at.w,
      h: at.h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      sizingW: "fixed",
      sizingH: "fixed",
      runs: [{ text: words, ...run }],
      align: at.align as "left" | "right",
      valign: "middle",
      lineHeight: 1.2,
      autoSize: "fixed",
      ...more,
    });
  const past = ends ? 0 : 60;
  engine.transact(() => {
    if (plate) {
      const words = slide.sample ? past + 188 : 15 * `${n}`.length;
      const w = words + 2 * PAD;
      engine.writeNode({
        type: "rect",
        id: engine.newId(),
        parentId: page,
        index: engine.indexFor(page),
        name: "Behind the number",
        role: numbered,
        x: at.align === "right" ? at.x + W + PAD - w : at.x - PAD,
        y: at.y - 6,
        w,
        h: H + 12,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fills: [{ t: "solid", color: look.colours.ground }],
        strokes: [],
        sizingW: "fixed",
        sizingH: "fixed",
        radius: 6,
      });
    }
    if (!ends) text("Page number", `${n}`, at.x, { role: numbered });
    if (slide.sample) text(SAMPLE, SAMPLE, at.x + (at.align === "right" ? -past : past), {});
  }, "ai");
}

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

// what a look at the page alone cannot know: the words and numbers the slide has to show
export function missing(engine: Engine, page: string, { slide }: SlideBrief): Issue[] {
  const all = engine.store.descendants(page).map((id) => engine.store.get(id)!);
  const words = all.flatMap((n) =>
    n.type === "text" ? [plain(n.runs.map((r) => r.text).join(""))] : [],
  );
  const said = words.join(" ");
  const add = (message: string): Issue => ({ id: page, severity: "error", message });
  // a title may be split over several layers, one line each
  const left = slide.title.split(/\s+/).filter((w) => plain(w) && !said.includes(plain(w)));
  return [
    ...(left.length
      ? [add(`the title "${slide.title}" is not on the slide word for word; set it`)]
      : []),
    ...(slide.chart.form !== "none" && !all.some((n) => n.type === "group" && n.name === "Chart")
      ? [add("the numbers are not on the slide; draw them with draw_chart")]
      : []),
  ];
}
