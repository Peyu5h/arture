import { mirror, turn } from "@arture/photo";
import {
  Button,
  NumberField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@arture/ui";
import {
  ArrowLeftRight,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcwSquare,
  RotateCwSquare,
} from "lucide-react";
import { useRef } from "react";
import { Slider } from "@/editor/slider";
import type { Session } from "../session";
import { shaped, straightened } from "../stage/crop";
import { ratioOf } from "../stage/geometry";
import { Do, ic } from "./parts";

const SHAPES = [
  ["free", "Any shape"],
  ["same", "As it is"],
  ["1:1", "1:1"],
  ["4:5", "4:5"],
  ["5:4", "5:4"],
  ["2:3", "2:3"],
  ["3:2", "3:2"],
  ["3:4", "3:4"],
  ["4:3", "4:3"],
  ["9:16", "9:16"],
  ["16:9", "16:9"],
] as const;

export function CropOptions({ s, cut }: { s: Session; cut: NonNullable<Session["cut"]> }) {
  const { size } = s.photo;
  const { box } = cut;
  // the box before it was made smaller to turn it
  const whole = useRef(box);
  if (!cut.turn) whole.current = box;
  const all = { x: 0, y: 0, ...size };
  const shape = (to: string) => {
    const ratio = ratioOf(to, size);
    const next = ratio ? shaped(all, ratio) : box;
    whole.current = next;
    s.setCut({ ...straightened(next, cut.turn, size), shape: to });
  };
  const side = (to: { w?: number; h?: number }) => {
    const ratio = ratioOf(cut.shape, size);
    const w = to.w ?? (ratio ? to.h! * ratio : box.w);
    const h = to.h ?? (ratio ? to.w! / ratio : box.h);
    s.setCut({ box: { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h } });
  };
  // the picture is turned at once, and the crop begins again on it
  const now = (edit: () => void) => {
    edit();
    s.camera.fit(s.photo.size);
    s.use("crop");
  };
  const [a, b] = cut.shape.split(":");
  return (
    <>
      <Select value={cut.shape} onValueChange={shape}>
        <SelectTrigger aria-label="Shape" className="w-28">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SHAPES.map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {b && a !== b && (
        <Do label="Swap width and height" onClick={() => shape(`${b}:${a}`)}>
          <ArrowLeftRight {...ic} />
        </Do>
      )}
      <NumberField label="W" value={box.w} min={8} className="w-20" onCommit={(w) => side({ w })} />
      <NumberField label="H" value={box.h} min={8} className="w-20" onCommit={(h) => side({ h })} />
      <div className="w-64">
        <Slider
          label="Straighten"
          min={-45}
          max={45}
          step={0.5}
          value={cut.turn}
          onMove={(v) => s.setCut(straightened(whole.current, v, size))}
          onChange={(v) => s.setCut(straightened(whole.current, v, size))}
        />
      </div>
      <Do label="Turn left" onClick={() => now(() => turn(s.photo, -1))}>
        <RotateCcwSquare {...ic} />
      </Do>
      <Do label="Turn right" onClick={() => now(() => turn(s.photo, 1))}>
        <RotateCwSquare {...ic} />
      </Do>
      <Do label="Mirror left to right" onClick={() => now(() => mirror(s.photo, "x"))}>
        <FlipHorizontal2 {...ic} />
      </Do>
      <Do label="Mirror top to bottom" onClick={() => now(() => mirror(s.photo, "y"))}>
        <FlipVertical2 {...ic} />
      </Do>
      <span className="flex-1" />
      <Button onClick={() => s.endCrop(false)}>Cancel</Button>
      <Button variant="primary" onClick={() => s.endCrop(true)}>
        Crop
      </Button>
    </>
  );
}
