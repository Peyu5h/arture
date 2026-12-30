import { cn, Tooltip } from "@arture/ui";
import { ArrowLeftRight, Layers, SlidersHorizontal } from "lucide-react";
import { DragInput } from "@/editor/slider";
import { iconBtn } from "@/editor/toolbar";
import type { Session } from "./session";
import { TOOLS } from "./tools";

const ic = { size: 17, strokeWidth: 1.25, absoluteStrokeWidth: true, "aria-hidden": true } as const;
export type Panel = "adjust" | "layers";

export function Rail({
  s,
  panel,
  onPanel,
}: {
  s: Session;
  // which of the panels lies over the picture on a phone
  panel: Panel | null;
  onPanel: (p: Panel | null) => void;
}) {
  return (
    <div className="flex shrink-0 border-border bg-surface max-md:order-last max-md:items-center max-md:overflow-x-auto max-md:border-t max-md:p-1 max-md:pb-[calc(4px+env(safe-area-inset-bottom))] md:w-11 md:flex-col md:items-center md:overflow-y-auto md:border-r md:py-1.5 md:[scrollbar-width:none]">
      <div role="toolbar" aria-label="Tools" className="flex gap-0.5 md:flex-col">
        {TOOLS.map(({ id, label, key, Icon }) => (
          <Tooltip key={id} label={label} keys={key} side="right">
            <button
              type="button"
              aria-label={label}
              aria-pressed={s.tool === id}
              onClick={() => s.use(id)}
              className={cn(
                iconBtn,
                "shrink-0",
                s.tool === id && "bg-accent text-accent-fg hover:bg-accent-hover",
              )}
            >
              <Icon {...ic} />
            </button>
          </Tooltip>
        ))}
      </div>
      <Colors s={s} />
      <div className="sticky -right-1 ml-auto flex gap-0.5 bg-surface pr-1 pl-2 md:hidden">
        {(
          [
            ["adjust", "Adjust", SlidersHorizontal],
            ["layers", "Layers", Layers],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            aria-pressed={panel === id}
            onClick={() => onPanel(panel === id ? null : id)}
            className={cn(iconBtn, "shrink-0", panel === id && "bg-surface-active")}
          >
            <Icon {...ic} />
          </button>
        ))}
      </div>
    </div>
  );
}

// the colour that is painted with, and the one it swaps with
function Colors({ s }: { s: Session }) {
  const [front, back] = s.colors;
  const well = (label: string, value: string, set: (c: string) => void, className: string) => (
    <span
      className={cn(
        "absolute size-5 rounded-xs ring-1 ring-border-control has-focus-visible:outline-2 has-focus-visible:outline-ring",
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
    <div className="flex items-center gap-1 max-md:ml-2 md:mt-3 md:flex-col">
      <div className="relative size-8 shrink-0">
        {well("Other colour", back, (c) => s.setColors([front, c]), "right-0 bottom-0")}
        {well("Colour", front, (c) => s.setColors([c, back]), "top-0 left-0")}
      </div>
      <Tooltip label="Swap the colours" keys="X" side="right">
        <button
          type="button"
          aria-label="Swap the colours"
          onClick={() => s.setColors([back, front])}
          className={cn(iconBtn, "size-6 shrink-0")}
        >
          <ArrowLeftRight size={12} strokeWidth={1.5} aria-hidden />
        </button>
      </Tooltip>
    </div>
  );
}
