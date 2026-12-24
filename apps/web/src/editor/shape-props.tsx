"use client";

import type { Node } from "@arture/schema";
import { NumberField, Tooltip } from "@arture/ui";
import {
  FlipHorizontal2,
  FlipVertical2,
  RotateCw,
  SquareDashed,
  SquareRoundCorner,
} from "lucide-react";
import { canFlip, turned } from "./actions";

const g = { size: 12, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

type Commit = (props: Record<string, unknown>) => void;

const FLIPS = [
  { axis: "x", label: "Flip horizontal", keys: "Shift H", Icon: FlipHorizontal2 },
  { axis: "y", label: "Flip vertical", keys: "Shift V", Icon: FlipVertical2 },
] as const;

// rotation for every layer, corner radius where the shape has one, and what can be mirrored
export function Shape({ n, onCommit }: { n: Node; onCommit: Commit }) {
  const r = "radius" in n ? (typeof n.radius === "number" ? n.radius : n.radius[0]) : undefined;
  return (
    <div className="grid grid-cols-2 gap-1">
      <NumberField
        label="Rotation"
        glyph={<RotateCw {...g} />}
        value={Math.round(n.rotation)}
        onCommit={(v) => onCommit({ rotation: ((v % 360) + 360) % 360 })}
      />
      {r !== undefined && (
        <NumberField
          label="Corner radius"
          glyph={<SquareRoundCorner {...g} />}
          value={r}
          min={0}
          max={Math.floor(Math.min(n.w, n.h) / 2)}
          onCommit={(radius) => onCommit({ radius })}
        />
      )}
      {canFlip(n) && (
        <div className="grid grid-cols-2 gap-1">
          {FLIPS.map(({ axis, label, keys, Icon }) => (
            <Tooltip key={axis} label={label} keys={keys}>
              <button
                type="button"
                aria-label={label}
                aria-pressed={"flip" in n && !!n.flip?.includes(axis)}
                onClick={() => onCommit({ flip: turned(n, axis) })}
                className="grid h-7 place-items-center rounded-sm border border-border text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active aria-pressed:bg-surface-active aria-pressed:text-fg"
              >
                <Icon {...g} size={14} />
              </button>
            </Tooltip>
          ))}
        </div>
      )}
    </div>
  );
}

export function Border({
  n,
  onCommit,
  colorRow,
}: {
  n: Node & { strokes: { paint: { t: string; color?: string }; width: number }[] };
  onCommit: Commit;
  colorRow: (value: string, onPick: (c: string) => void) => React.ReactNode;
}) {
  const s = n.strokes[0];
  const color = s?.paint.t === "solid" && s.paint.color ? s.paint.color : "#1f1d1a";
  const width = s?.width ?? 0;
  const set = (c: string, w: number) =>
    onCommit({
      strokes: w > 0 ? [{ paint: { t: "solid", color: c }, width: w, align: "inside" }] : [],
    });
  return (
    <div className="grid grid-cols-2 items-center gap-1">
      <NumberField
        label="Border width"
        glyph={<SquareDashed {...g} />}
        value={width}
        min={0}
        max={200}
        onCommit={(w) => set(color, w)}
      />
      {colorRow(color, (c) => set(c, width || 2))}
    </div>
  );
}
