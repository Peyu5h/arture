import type { z } from "zod";
import type { Project, ShapeClip, TextClip } from "../model/schema";
import type { Motion, Side } from "../model/style";

export type Frame = Pick<Project, "w" | "h" | "fps">;
type Free<T> = Omit<T, "id" | "type" | "trackId" | "start" | "dur" | "enter" | "exit" | "loop">;
type By = NonNullable<Motion["by"]>;
// a kind of motion, its seconds, and what comes one after another or from which side
type Way = readonly [Motion["type"], number, (By | Side)?, Side?];

interface Timed {
  // seconds after the start and before the end
  from?: number;
  until?: number;
  in?: Way;
  out?: Way;
  loop?: readonly [NonNullable<z.input<typeof TextClip>["loop"]>["type"], number];
}
export type Words = Timed & { kind: "text" } & Partial<Free<z.input<typeof TextClip>>> & {
    text: string;
  };
export type Form = Timed & { kind: "shape" } & Partial<Free<z.input<typeof ShapeClip>>>;
export type Part = Words | Form;

// a frame measured the way the presets are drawn: `u` is a hundredth of its short side, and more in
// a wide one, which has room for it. the edges keep clear of what a phone puts over upright video
export function kitOf({ w, h }: Frame) {
  const short = Math.min(w, h) / 100;
  const tall = h / w > 1.2;
  const wide = w / h > 1.2;
  // upright video is seen on a phone, under its buttons
  const story = h / w > 1.5;
  const u = short * (wide ? 1.22 : 1);
  const side = wide ? 9 * short : 7 * short;
  return {
    u,
    // small words, large enough for a phone
    s: story ? 1.4 * u : u,
    w,
    h,
    tall,
    wide,
    left: side - w / 2,
    right: w / 2 - side,
    top: (story ? 25 : 10) * short - h / 2,
    low: h / 2 - (story ? 38 : 15) * short,
    // the most room for a line of words
    room: Math.min(w - side * 2, 116 * u),
  };
}
export type Kit = ReturnType<typeof kitOf>;

// enough to read white words over a light picture, too little to be seen as a shadow
const SOFT = { color: "#00000052", y: 0.02, blur: 0.4 };
export const words = (text: string, size: number, o: Omit<Words, "kind" | "text"> = {}): Words => ({
  kind: "text",
  text,
  size,
  ...(!o.background && !o.outline && light(o.color) && { shadow: SOFT }),
  ...o,
});
const light = (color = "#ffffff") => /^#[a-f]/i.test(color);
export const form = (w: number, h: number, o: Omit<Form, "kind" | "w" | "h"> = {}): Form => ({
  kind: "shape",
  w,
  h,
  ...o,
});

const SIDES = new Set(["left", "right", "up", "down"]);
function motion(way: Way | undefined, fps: number): Motion | undefined {
  if (!way) return undefined;
  const [type, seconds, ...more] = way;
  const by = more.find((m) => m && !SIDES.has(m)) as By | undefined;
  const from = more.find((m) => m && SIDES.has(m)) as Side | undefined;
  return {
    type,
    dur: Math.max(1, Math.round(seconds * fps)),
    ...(by && { by }),
    ...(from && { from }),
  };
}

// what a shape is listed as
const called = ({ name, w = 0, h = 0, shape }: Form, kit: Kit) => {
  if (name) return name;
  if (w >= kit.w) return h >= kit.h ? "Background" : "Bar";
  if (shape === "ellipse") return "Dot";
  return Math.min(w, h) < Math.max(w, h) / 10 ? "Line" : "Card";
};

// one part as a clip `dur` frames long, counted from the preset's start
export function clipOf(part: Part, kit: Kit, dur: number, fps: number) {
  const { kind, from = 0, until = 0, in: enter, out: exit, loop, ...props } = part;
  const start = Math.min(dur - 1, Math.round(from * fps));
  const end = Math.max(start + 1, dur - Math.round(until * fps));
  const px = (n: number | undefined) => Math.round(n ?? 0);
  return {
    type: kind,
    start,
    dur: end - start,
    props: {
      ...props,
      x: px(props.x),
      y: px(props.y),
      ...(kind === "text" && { w: px((props as Words).w ?? kit.room) }),
      ...(kind === "text" && { size: px((props as Words).size) }),
      ...(kind === "shape" && {
        name: called(props as Form, kit),
        w: px((props as Form).w),
        h: px((props as Form).h),
      }),
      ...(enter && { enter: motion(enter, fps) }),
      ...(exit && { exit: motion(exit, fps) }),
      ...(loop && { loop: { type: loop[0], dur: Math.round(loop[1] * fps) } }),
    } as Record<string, unknown>,
  };
}
export type Made = ReturnType<typeof clipOf>;

// the row each part goes in: in front of every earlier one it shares a moment with
export function rows(parts: readonly Pick<Made, "start" | "dur">[]) {
  const out: number[] = [];
  parts.forEach((p, i) => {
    const under = parts
      .slice(0, i)
      .flatMap((q, k) => (q.start < p.start + p.dur && p.start < q.start + q.dur ? [out[k]!] : []));
    out.push(Math.max(-1, ...under) + 1);
  });
  return out;
}
