import { canMove, change, type Layer, mirror, mirrored, spun, turn } from "@arture/photo";
import {
  Button,
  cn,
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
  RotateCw,
  RotateCwSquare,
} from "lucide-react";
import { type ReactNode, useRef } from "react";
import { Slider } from "@/editor/slider";
import { iconBtn } from "@/editor/toolbar";
import type { Session } from "./session";
import { shaped, straightened } from "./stage/crop";
import { ratioOf } from "./stage/geometry";

const ic = { size: 16, strokeWidth: 1.25, absoluteStrokeWidth: true, "aria-hidden": true } as const;

// what the tool in hand can be set to
export function Options({ s }: { s: Session }) {
  const inside = s.cut ? (
    <CropOptions s={s} cut={s.cut} />
  ) : s.tool === "move" ? (
    <MoveOptions s={s} />
  ) : null;
  if (!inside) return null;
  return (
    <div
      role="toolbar"
      aria-label="Options of the tool"
      className="flex h-10 shrink-0 items-center gap-1.5 overflow-x-auto border-border border-b bg-surface px-2 text-xs [&>*]:shrink-0"
    >
      {inside}
    </div>
  );
}

const Do = ({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className={cn(iconBtn, "size-7")}
  >
    {children}
  </button>
);

function MoveOptions({ s }: { s: Session }) {
  const { layer: l } = s;
  if (!l) return <span className="px-1 text-fg-muted">Choose a layer to move it.</span>;
  if (!canMove({ ...l, locked: false, visible: true } as Layer))
    return <span className="px-1 text-fg-muted">This layer lies over the whole picture.</span>;
  if (l.locked)
    return (
      <>
        <span className="px-1 text-fg-muted">{l.name} is locked in its place.</span>
        <Button size="xs" onClick={() => change(s.photo, l.id, { locked: false })}>
          Unlock
        </Button>
      </>
    );
  const field = (label: string, value: number, to: (v: number) => Partial<Layer>, min?: number) => (
    <NumberField
      label={label}
      value={value}
      {...(min !== undefined && { min })}
      className="w-20"
      onCommit={(v) => change(s.photo, l.id, to(v))}
    />
  );
  const flip = (axis: "x" | "y") => {
    const middle = { w: l.x * 2 + l.w, h: l.y * 2 + l.h };
    const { flip, rotation } = mirrored(l, axis, middle);
    change(s.photo, l.id, { flip, rotation });
  };
  const keeps = l.w / l.h;
  const { size } = s.photo;
  const lay = (k: number) => {
    const [w, h] = [l.w * k, l.h * k];
    change(s.photo, l.id, { w, h, x: (size.w - w) / 2, y: (size.h - h) / 2, rotation: 0 });
  };
  return (
    <>
      {field("X", l.x, (x) => ({ x }))}
      {field("Y", l.y, (y) => ({ y }))}
      {field("W", l.w, (w) => ({ w, h: w / keeps }), 1)}
      {field("H", l.h, (h) => ({ h, w: h * keeps }), 1)}
      <NumberField
        label="Turn"
        glyph={<RotateCw size={12} strokeWidth={1.5} aria-hidden />}
        value={l.rotation}
        className="w-18"
        onCommit={(v) => change(s.photo, l.id, { rotation: spun(l, v).rotation })}
      />
      <Do label="Mirror the layer left to right" onClick={() => flip("x")}>
        <FlipHorizontal2 {...ic} />
      </Do>
      <Do label="Mirror the layer top to bottom" onClick={() => flip("y")}>
        <FlipVertical2 {...ic} />
      </Do>
      <Button size="xs" onClick={() => lay(Math.min(size.w / l.w, size.h / l.h))}>
        Fit
      </Button>
      <Button size="xs" onClick={() => lay(Math.max(size.w / l.w, size.h / l.h))}>
        Fill
      </Button>
    </>
  );
}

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

function CropOptions({ s, cut }: { s: Session; cut: NonNullable<Session["cut"]> }) {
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
