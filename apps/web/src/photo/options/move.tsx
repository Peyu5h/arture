import { canMove, change, type Layer, mirrored, spun } from "@arture/photo";
import { Button, NumberField } from "@arture/ui";
import { FlipHorizontal2, FlipVertical2, RotateCw } from "lucide-react";
import type { Session } from "../session";
import { Do, ic } from "./parts";

export function MoveOptions({ s }: { s: Session }) {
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
