"use client";

import type { Node } from "@arture/schema";
import { NumberField, Tooltip } from "@arture/ui";
import { FlipHorizontal2, FlipVertical2, RotateCw, SquareDashed } from "lucide-react";
import { canFlip, turned } from "./actions";
import type { Edit } from "./look-props";
import { ColorRow } from "./panel-parts";

const g = { size: 12, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

type Commit = (props: Record<string, unknown>) => void;

const FLIPS = [
  { axis: "x", label: "Flip horizontal", keys: "Shift H", Icon: FlipHorizontal2 },
  { axis: "y", label: "Flip vertical", keys: "Shift V", Icon: FlipVertical2 },
] as const;

// rotation for every layer, and what can be mirrored
export function Turn({ n, onCommit }: { n: Node; onCommit: Commit }) {
  return (
    <div className="grid grid-cols-2 gap-1">
      <NumberField
        label="Rotation"
        glyph={<RotateCw {...g} />}
        value={Math.round(n.rotation)}
        onCommit={(v) => onCommit({ rotation: ((v % 360) + 360) % 360 })}
      />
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
  edit,
}: {
  n: Node & { strokes: { paint: { t: string; color?: string }; width: number }[] };
  edit: Edit;
}) {
  const s = n.strokes[0];
  const color = s?.paint.t === "solid" && s.paint.color ? s.paint.color : "#1f1d1a";
  const width = s?.width ?? 0;
  const line = (c: string, w: number) => ({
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
        onCommit={(w) => edit.set("Border", line(color, w))}
      />
      <ColorRow
        label="Border colour"
        value={color}
        onMove={(c) => edit.show(line(c, width || 2))}
        onCommit={(c) => edit.set("Border", line(c, width || 2))}
      />
    </div>
  );
}
