import {
  BANDS,
  type Band,
  type Develop,
  develop,
  type Layer,
  type Slider as SliderId,
} from "@arture/photo";
import { cn } from "@arture/ui";
import { ChevronRight, RotateCcw } from "lucide-react";
import { type ReactNode, useState } from "react";
import { ColorRow } from "@/editor/panel-parts";
import { Slider } from "@/editor/slider";
import type { Session } from "../session";
import { CurveBox } from "./curves";
import { LevelsBox } from "./levels";
import { LooksBox } from "./looks";

type Row = [id: SliderId, label: string, min?: number, max?: number];
const LIGHT: Row[] = [
  ["exposure", "Exposure"],
  ["contrast", "Contrast"],
  ["highlights", "Highlights"],
  ["shadows", "Shadows"],
  ["whites", "Whites"],
  ["blacks", "Blacks"],
];
const COLOUR: Row[] = [
  ["temperature", "Temperature"],
  ["tint", "Tint"],
  ["vibrance", "Vibrance"],
  ["saturation", "Saturation"],
  ["hue", "Hue", -180, 180],
];
const DETAIL: Row[] = [
  ["clarity", "Clarity"],
  ["sharpen", "Sharpen", 0],
  ["smooth", "Reduce noise", 0],
  ["blur", "Blur", 0, 250],
];
const FINISH: Row[] = [
  ["vignette", "Vignette"],
  ["grain", "Grain", 0],
  ["fade", "Fade", 0],
];
const SWATCH: Record<Band, string> = {
  red: "#d64545",
  orange: "#df8a3c",
  yellow: "#d9c23f",
  green: "#5a9e54",
  aqua: "#3fa7a0",
  blue: "#4a7fd0",
  purple: "#8a63c7",
  magenta: "#c25a9c",
};
const KEYS = {
  light: LIGHT.map((r) => r[0]),
  colour: COLOUR.map((r) => r[0]),
  detail: DETAIL.map((r) => r[0]),
  finish: FINISH.map((r) => r[0]),
};

// the settings of one layer: a change shows at once and is written when it is let go
export type Edit = {
  d: Develop;
  try: (patch: Develop) => void;
  set: (patch: Develop) => void;
};

export function DevelopPanel({ s, layer }: { s: Session; layer: Layer }) {
  const d = layer.develop ?? {};
  const edit: Edit = {
    d,
    try: (patch) => s.try(layer.id, { develop: { ...d, ...patch } }),
    set: (patch) => {
      s.try(null);
      develop(s.photo, layer.id, patch, `develop ${Object.keys(patch)}`);
    },
  };
  const rows = (all: Row[]) =>
    all.map(([id, label, min = -100, max = 100]) => (
      <Slider
        key={id}
        label={label}
        min={min}
        max={max}
        value={d[id] ?? 0}
        onMove={(v) => edit.try({ [id]: v })}
        onChange={(v) => edit.set({ [id]: v })}
      />
    ));
  return (
    <div>
      <Fold title="Looks" keys={["look"]} edit={edit}>
        <LooksBox s={s} edit={edit} />
      </Fold>
      <Fold title="Light" keys={KEYS.light} edit={edit}>
        {rows(LIGHT)}
      </Fold>
      <Fold title="Colour" keys={KEYS.colour} edit={edit}>
        {rows(COLOUR)}
      </Fold>
      <Fold title="Curves" keys={["curves"]} edit={edit}>
        <CurveBox s={s} edit={edit} />
      </Fold>
      <Fold title="Levels" keys={["levels"]} edit={edit}>
        <LevelsBox s={s} edit={edit} />
      </Fold>
      <Fold title="Single colours" keys={["mix"]} edit={edit}>
        <Mix edit={edit} />
      </Fold>
      <Fold title="Detail" keys={KEYS.detail} edit={edit}>
        {rows(DETAIL)}
      </Fold>
      <Fold title="Finish" keys={KEYS.finish} edit={edit}>
        {rows(FINISH)}
      </Fold>
      <Fold
        title="Style"
        keys={["mono", "invert", "duotone", "split", "posterize", "threshold", "pixelate"]}
        edit={edit}
      >
        <Style edit={edit} />
      </Fold>
    </div>
  );
}

const KEY = "arture:photo-open";
// which groups are open, on this device
function opened(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (Array.isArray(list)) return list;
  } catch {}
  return ["Light", "Colour"];
}
// a group of settings that folds away; it says when something in it is set, and can take it back
function Fold({
  title,
  keys,
  edit,
  children,
}: {
  title: string;
  keys: readonly (keyof Develop)[];
  edit: Edit;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(() => opened().includes(title));
  const turn = () => {
    const rest = opened().filter((t) => t !== title);
    localStorage.setItem(KEY, JSON.stringify(open ? rest : [...rest, title]));
    setOpen(!open);
  };
  const used = keys.some((k) => edit.d[k] !== undefined);
  return (
    <section className="border-border border-b">
      <div className="flex h-9 items-center pr-1.5 hover:bg-surface-hover">
        <button
          type="button"
          aria-expanded={open}
          onClick={turn}
          className="flex h-full min-w-0 flex-1 items-center gap-1.5 pl-3 text-left font-medium text-xs focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2"
        >
          <ChevronRight
            size={12}
            strokeWidth={1.5}
            aria-hidden
            className={cn("transition-transform duration-(--duration-fast)", open && "rotate-90")}
          />
          {title}
          {used && <span className="size-1 rounded-full bg-fg" title="Changed" />}
        </button>
        {used && (
          <button
            type="button"
            aria-label={`Reset ${title.toLowerCase()}`}
            title="Reset"
            onClick={() => edit.set(Object.fromEntries(keys.map((k) => [k, undefined])))}
            className="grid size-6 place-items-center rounded-xs text-fg-muted hover:bg-surface-active hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
          >
            <RotateCcw size={12} strokeWidth={1.5} aria-hidden />
          </button>
        )}
      </div>
      {open && <div className="space-y-1 px-3 pb-3">{children}</div>}
    </section>
  );
}

function Mix({ edit }: { edit: Edit }) {
  const [band, setBand] = useState<Band>("red");
  const now = edit.d.mix?.[band] ?? {};
  const mix = (patch: object) => ({ mix: { ...edit.d.mix, [band]: { ...now, ...patch } } });
  return (
    <>
      <div role="radiogroup" aria-label="Colour to change" className="flex justify-between py-1">
        {BANDS.map((b) => (
          // biome-ignore lint/a11y/useSemanticElements: a swatch, not a round button
          <button
            key={b}
            type="button"
            role="radio"
            aria-checked={band === b}
            aria-label={`${b[0]!.toUpperCase()}${b.slice(1)}`}
            title={`${b[0]!.toUpperCase()}${b.slice(1)}`}
            onClick={() => setBand(b)}
            style={{ background: SWATCH[b] }}
            className="size-5 rounded-xs focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 aria-checked:outline-2 aria-checked:outline-fg aria-checked:outline-offset-1"
          />
        ))}
      </div>
      {(
        [
          ["h", "Hue"],
          ["s", "Saturation"],
          ["l", "Lightness"],
        ] as const
      ).map(([k, label]) => (
        <Slider
          key={band + k}
          label={label}
          min={-100}
          max={100}
          value={now[k] ?? 0}
          onMove={(v) => edit.try(mix({ [k]: v }))}
          onChange={(v) => edit.set(mix({ [k]: v }))}
        />
      ))}
    </>
  );
}

const DUO: [string, string] = ["#1b1f3b", "#f3d9a4"];
const SPLIT = { shadows: "#1f4a5c", lights: "#e8b87a", amount: 40 };
function Style({ edit }: { edit: Edit }) {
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
