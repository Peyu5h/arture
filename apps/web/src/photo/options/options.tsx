import type { Session } from "../session";
import { CHOOSES, TIPS } from "../tools";
import { ChooseOptions } from "./choose";
import { CropOptions } from "./crop";
import { MoveOptions } from "./move";
import { PaintOptions } from "./paint";

// what the tool in hand can be set to
export function Options({ s }: { s: Session }) {
  const inside = s.cut ? (
    <CropOptions s={s} cut={s.cut} />
  ) : s.tool === "move" ? (
    <MoveOptions s={s} />
  ) : CHOOSES.has(s.tool) ? (
    <ChooseOptions s={s} />
  ) : s.tool in TIPS ? (
    <PaintOptions s={s} />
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
