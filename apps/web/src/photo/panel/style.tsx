import { ColorRow } from "@/editor/panel-parts";
import { Slider } from "@/editor/slider";
import type { Edit } from "./edit";

const DUO: [string, string] = ["#1b1f3b", "#f3d9a4"];
const SPLIT = { shadows: "#1f4a5c", lights: "#e8b87a", amount: 40 };
export function Style({ edit }: { edit: Edit }) {
  const { d } = edit;
  const split = d.split ?? { ...SPLIT, amount: 0 };
  return (
    <>
      <Tick label="Black and white" on={!!d.mono} onChange={(mono) => edit.set({ mono })} />
      <Tick label="Negative" on={!!d.invert} onChange={(invert) => edit.set({ invert })} />
      <Tick
        label="Two tones"
        on={!!d.duotone}
        onChange={(on) => edit.set({ duotone: on ? DUO : undefined })}
      />
      {d.duotone && (
        <div className="grid grid-cols-2 gap-1 pb-1">
          {(["Dark tone", "Light tone"] as const).map((label, i) => {
            const pair = (c: string) => (i ? [d.duotone![0], c] : [c, d.duotone![1]]);
            return (
              <ColorRow
                key={label}
                label={label}
                value={d.duotone![i]!}
                onMove={(c) => edit.try({ duotone: pair(c) as [string, string] })}
                onCommit={(c) => edit.set({ duotone: pair(c) as [string, string] })}
              />
            );
          })}
        </div>
      )}
      <Slider
        label="Tinted light"
        min={0}
        max={100}
        value={split.amount ?? 0}
        onMove={(amount) => edit.try({ split: { ...split, amount } })}
        onChange={(amount) => edit.set({ split: { ...split, amount } })}
      />
      {d.split && (
        <div className="grid grid-cols-2 gap-1 pb-1">
          {(["shadows", "lights"] as const).map((k) => (
            <ColorRow
              key={k}
              label={k === "shadows" ? "Colour of the shadows" : "Colour of the lights"}
              value={split[k]}
              onMove={(c) => edit.try({ split: { ...split, [k]: c } })}
              onCommit={(c) => edit.set({ split: { ...split, [k]: c } })}
            />
          ))}
        </div>
      )}
      <Slider
        label="Fewer tones"
        min={0}
        max={16}
        value={d.posterize ? 18 - d.posterize : 0}
        onMove={(v) => edit.try({ posterize: v ? 18 - v : undefined })}
        onChange={(v) => edit.set({ posterize: v ? 18 - v : undefined })}
      />
      <Slider
        label="Threshold"
        min={0}
        max={100}
        value={Math.round((d.threshold ?? 0) * 100)}
        onMove={(v) => edit.try({ threshold: v ? v / 100 : undefined })}
        onChange={(v) => edit.set({ threshold: v ? v / 100 : undefined })}
      />
      <Slider
        label="Pixels"
        min={0}
        max={200}
        value={d.pixelate ?? 0}
        onMove={(pixelate) => edit.try({ pixelate })}
        onChange={(pixelate) => edit.set({ pixelate })}
      />
    </>
  );
}

const Tick = ({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) => (
  <label className="flex h-6 items-center justify-between text-fg-muted text-xs">
    {label}
    <input
      type="checkbox"
      checked={on}
      onChange={(e) => onChange(e.target.checked)}
      className="size-3.5 accent-(--accent)"
    />
  </label>
);
