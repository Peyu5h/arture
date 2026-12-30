import type { Levels } from "@arture/photo";
import { Button } from "@arture/ui";
import { Slider } from "@/editor/slider";
import { input } from "../reading";
import type { Session } from "../session";
import type { Edit } from "./edit";
import { type Counts, countsOf, Histogram } from "./histogram";

const PLAIN: Levels = { black: 0, mid: 1, white: 1, from: 0, to: 1 };

// the darkest and the lightest that are really there, but for a few stray px
export function endsOf({ y }: Pick<Counts, "y">, stray = 0.004): [number, number] {
  const all = y.reduce((a, b) => a + b, 0) * stray;
  const edge = (from: number, by: 1 | -1) => {
    let sum = 0;
    for (let i = from; i >= 0 && i < 256; i += by) {
      sum += y[i]!;
      if (sum > all) return i / 255;
    }
    return from / 255;
  };
  const [a, b] = [edge(0, 1), edge(255, -1)];
  return b - a > 0.05 ? [a, b] : [0, 1];
}

export function LevelsBox({ s, edit }: { s: Session; edit: Edit }) {
  const l = edit.d.levels ?? PLAIN;
  const row = (label: string, k: keyof Levels, scale: number, min: number, max: number) => (
    <Slider
      label={label}
      min={min}
      max={max}
      value={Math.round(l[k] * scale)}
      onMove={(v) => edit.try({ levels: { ...l, [k]: v / scale } })}
      onChange={(v) => edit.set({ levels: { ...l, [k]: v / scale } })}
    />
  );
  const auto = () => {
    const px = input(s, 256);
    if (!px) return;
    const [black, white] = endsOf(countsOf(px));
    edit.set({ levels: { ...PLAIN, black, white } });
  };
  return (
    <>
      <Histogram s={s} />
      {row("Black", "black", 255, 0, 254)}
      {row("Middle", "mid", 100, 10, 400)}
      {row("White", "white", 255, 1, 255)}
      {row("Darkest", "from", 255, 0, 255)}
      {row("Lightest", "to", 255, 0, 255)}
      <Button size="sm" className="mt-1 w-full" onClick={auto}>
        Set automatically
      </Button>
    </>
  );
}
