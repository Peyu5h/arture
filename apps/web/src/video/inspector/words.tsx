import { cn, NumberField, SegmentedControl } from "@arture/ui";
import type { ClipOf } from "@arture/video";
import { AlignCenter, AlignLeft, AlignRight, Bold } from "lucide-react";
import type { ReactNode } from "react";
import { FontPicker } from "@/editor/font-picker";
import { iconBtn } from "@/editor/toolbar";
import { ColorRow, Section } from "../controls";
import type { Edit } from "./edit";

export const TEXT_ID = "video-text";
const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

export function Words({ clip, live, set }: Edit & { clip: ClipOf<"text"> }) {
  const flag = (on: boolean): string => cn(iconBtn, "size-7", on && "bg-surface-active");
  const aligns: { value: ClipOf<"text">["align"]; label: string; icon: ReactNode }[] = [
    { value: "left", label: "Align left", icon: <AlignLeft {...ic} /> },
    { value: "center", label: "Align centre", icon: <AlignCenter {...ic} /> },
    { value: "right", label: "Align right", icon: <AlignRight {...ic} /> },
  ];
  return (
    <Section title="Text">
      <textarea
        id={TEXT_ID}
        aria-label="Text content"
        value={clip.text}
        maxLength={2000}
        onChange={(e) => live({ text: e.target.value })}
        onBlur={(e) => set("Edit text", { text: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.blur();
        }}
        className="min-h-16 w-full resize-y rounded-sm border border-border-strong bg-surface px-2 py-1.5 text-xs outline-none hover:border-border-control focus:border-ring"
      />
      <div className="flex items-center gap-1 [&>button:first-child]:w-full [&>button:first-child]:flex-1">
        <FontPicker
          value={clip.font}
          onPick={(f) => set("Font", { font: f.family, weight: f.weight })}
        />
        <button
          type="button"
          aria-label="Bold"
          aria-pressed={clip.weight >= 600}
          onClick={() => set("Bold", { weight: clip.weight >= 600 ? 400 : 700 })}
          className={flag(clip.weight >= 600)}
        >
          <Bold {...ic} />
        </button>
      </div>
      <div className="flex items-center justify-between gap-1">
        <NumberField
          label="Text size"
          glyph="A"
          value={clip.size}
          min={4}
          max={2000}
          className="w-20"
          onCommit={(size) => set("Text size", { size })}
        />
        <SegmentedControl
          label="Alignment"
          items={aligns}
          value={clip.align}
          onChange={(align) => set("Align", { align })}
        />
      </div>
      <ColorRow
        label="Colour"
        value={clip.color}
        onLive={(color) => live({ color })}
        onCommit={(color) => set("Colour", { color })}
      />
      <label className="flex h-7 items-center gap-2 px-2 text-xs">
        <input
          type="checkbox"
          checked={!!clip.background}
          onChange={(e) =>
            // null removes it, undefined would be dropped on the way
            set("Text box", { background: e.target.checked ? "#000000b3" : (null as never) })
          }
          className="size-3.5 accent-(--brand)"
        />
        Box behind the words
      </label>
    </Section>
  );
}
