import type { AdjustmentLayer, CurvesAdjustmentChannel, LevelsAdjustmentChannel } from "ag-psd";
import { type Develop, type Point, tidy } from "../model/develop";

const CHANNELS = ["rgb", "r", "g", "b"] as const;
const PLAIN: LevelsAdjustmentChannel = {
  ...{ shadowInput: 0, highlightInput: 255, midtoneInput: 1 },
  ...{ shadowOutput: 0, highlightOutput: 255 },
};
const same = (a: LevelsAdjustmentChannel) =>
  Object.entries(PLAIN).every(([k, v]) => a[k as keyof LevelsAdjustmentChannel] === v);

const line = (c: CurvesAdjustmentChannel): Point[] =>
  c.map(({ input, output }) => [input / 255, output / 255]);

// the settings an adjustment layer comes to, or null when there is nothing like it here
export function fromPsd(a: AdjustmentLayer): Develop | null {
  if (a.type === "invert") return { invert: true };
  if (a.type === "threshold") return { threshold: (a.level ?? 128) / 255 };
  if (a.type === "posterize")
    return { posterize: Math.min(32, Math.max(2, Math.round(a.levels ?? 4))) };
  if (a.type === "levels") {
    const [all = PLAIN, ...others] = a.channels ?? [];
    if (others.some((c) => !same(c))) return null;
    const levels = {
      black: all.shadowInput / 255,
      mid: Math.max(0.1, all.midtoneInput),
      white: all.highlightInput / 255,
      from: all.shadowOutput / 255,
      to: all.highlightOutput / 255,
    };
    return tidy({ levels }) ?? {};
  }
  if (a.type === "curves" && a.channels) {
    const curves = Object.fromEntries(
      CHANNELS.flatMap((name, i) => {
        const c = a.channels![i];
        return c && c.length > 1 ? [[name, line(c)]] : [];
      }),
    );
    return tidy({ curves }) ?? {};
  }
  return null;
}

const points = (l: Point[] = []) =>
  l.map(([x, y]) => ({ input: Math.round(x * 255), output: Math.round(y * 255) }));

// an adjustment layer is one kind of change, so settings of several kinds have none
export function toPsd(develop: Develop = {}): AdjustmentLayer | null {
  const [kind, ...more] = Object.keys(develop);
  if (more.length) return null;
  const { invert, threshold, posterize, levels: l, curves } = develop;
  if (kind === "invert" && invert) return { type: "invert" };
  if (kind === "threshold") return { type: "threshold", level: Math.round(threshold! * 255) };
  if (kind === "posterize" && posterize) return { type: "posterize", levels: posterize };
  if (kind === "curves" && curves)
    return { type: "curves", channels: CHANNELS.map((c) => points(curves[c])) };
  if (kind !== "levels" || !l) return null;
  const [shadowInput, highlightInput, shadowOutput, highlightOutput] = [
    l.black,
    l.white,
    l.from,
    l.to,
  ].map((v) => Math.round(v * 255)) as [number, number, number, number];
  const all = { shadowInput, highlightInput, shadowOutput, highlightOutput, midtoneInput: l.mid };
  return { type: "levels", channels: [all] };
}
// whether an adjustment layer can be one there too
export const canAdjust = (develop: Develop | undefined) => !!toPsd(develop);
