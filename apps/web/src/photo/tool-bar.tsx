import { cn, Tooltip } from "@arture/ui";
import { ArrowLeftRight } from "lucide-react";
import { Tools } from "@/components/frame/tools";
import { DragInput } from "@/editor/slider";
import { iconBtn } from "@/editor/toolbar";
import type { Session } from "./session";
import { PLACES, type ToolId } from "./tools";
import { useSession } from "./use-session";

export function ToolBar({ s }: { s: Session }) {
  useSession(s);
  return (
    <Tools<ToolId> places={PLACES} tool={s.tool} onUse={(id) => s.use(id)}>
      <span aria-hidden className="mx-1.5 h-4 w-px shrink-0 bg-border" />
      <Colors s={s} />
    </Tools>
  );
}

// the colour that is painted with, and the one it swaps with
function Colors({ s }: { s: Session }) {
  const [front, back] = s.colors;
  const well = (label: string, value: string, set: (c: string) => void, className: string) => (
    <span
      className={cn(
        "absolute size-4.5 rounded-xs pointer-coarse:size-6 ring-1 ring-border-control has-focus-visible:outline-2 has-focus-visible:outline-ring",
        className,
      )}
      style={{ background: value }}
    >
      <DragInput
        type="color"
        aria-label={label}
        title={label}
        value={value}
        onMove={set}
        onDone={set}
        className="absolute inset-0 size-full cursor-default opacity-0"
      />
    </span>
  );
  return (
    <>
      <div className="relative size-7 shrink-0 pointer-coarse:size-9">
        {well("Other colour", back, (c) => s.setColors([front, c]), "right-0 bottom-0")}
        {well("Colour", front, (c) => s.setColors([c, back]), "top-0 left-0")}
      </div>
      <Tooltip label="Swap the colours" keys="X">
        <button
          type="button"
          aria-label="Swap the colours"
          onClick={() => s.setColors([back, front])}
          className={cn(iconBtn, "size-6 shrink-0")}
        >
          <ArrowLeftRight size={12} strokeWidth={1.5} aria-hidden />
        </button>
      </Tooltip>
    </>
  );
}
