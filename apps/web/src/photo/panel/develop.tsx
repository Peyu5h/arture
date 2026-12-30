import { develop, type Layer, type Slider as SliderId } from "@arture/photo";
import { Slider } from "@/editor/slider";
import type { Session } from "../session";
import { CurveBox } from "./curves";
import type { Edit } from "./edit";
import { Fold } from "./fold";
import { LevelsBox } from "./levels";
import { LooksBox } from "./looks";
import { Mix } from "./mix";
import { Style } from "./style";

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
const KEYS = {
  light: LIGHT.map((r) => r[0]),
  colour: COLOUR.map((r) => r[0]),
  detail: DETAIL.map((r) => r[0]),
  finish: FINISH.map((r) => r[0]),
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
