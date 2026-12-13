"use client";

import type { Node } from "@arture/schema";
import { NumberField } from "@arture/ui";
import { RotateCw, SquareDashed, SquareRoundCorner } from "lucide-react";

const g = { size: 12, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

type Commit = (props: Record<string, unknown>) => void;

// rotation for every layer, corner radius where the shape has one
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
