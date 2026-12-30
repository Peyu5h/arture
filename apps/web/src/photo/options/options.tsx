import type { Session } from "../session";
import { CHOOSES, TIPS, type ToolId } from "../tools";
import { ChooseOptions } from "./choose";
import { CropOptions } from "./crop";
import { MoveOptions } from "./move";
import { PaintOptions } from "./paint";
import { ShapeOptions } from "./shape";

const HINTS: Partial<Record<ToolId, string>> = {
  text: "Press where the words should begin, or press words that are there.",
  pick: "Press or drag to take a colour from the picture.",
  hand: "Drag to look around. Holding Space does the same with any tool.",
  zoom: "Press to come closer, with Alt to step back.",
};

// what the tool in hand can be set to
export function Options({ s }: { s: Session }) {
  const inside = s.cut ? (
    <CropOptions s={s} cut={s.cut} />
  ) : s.tool === "move" ? (
    <MoveOptions s={s} />
  ) : s.tool === "shape" ? (
    <ShapeOptions s={s} />
  ) : CHOOSES.has(s.tool) ? (
    <ChooseOptions s={s} />
  ) : s.tool in TIPS ? (
    <PaintOptions s={s} />
  ) : (
    HINTS[s.tool] && <span className="px-1 text-fg-muted">{HINTS[s.tool]}</span>
  );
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
