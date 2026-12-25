import { NumberField, SegmentedControl } from "@arture/ui";
import type { ClipOf } from "@arture/video";
import { AlignCenter, AlignLeft, AlignRight } from "lucide-react";
import type { ReactNode } from "react";
import { ColorRow, Section } from "../controls";
import type { Session } from "../session";
import { pinned, sized, sizeSeen } from "../stage/words";
import type { Edit } from "./edit";
import { Typeface } from "./typeface";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

export function Words({
  session,
  clip,
  live,
  set,
}: Edit & { session: Session; clip: ClipOf<"text"> }) {
  const keep = (label: string, props: Partial<ClipOf<"text">>) =>
    set(label, pinned(session, clip, props));
  const aligns: { value: ClipOf<"text">["align"]; label: string; icon: ReactNode }[] = [
    { value: "left", label: "Align left", icon: <AlignLeft {...ic} /> },
    { value: "center", label: "Align centre", icon: <AlignCenter {...ic} /> },
    { value: "right", label: "Align right", icon: <AlignRight {...ic} /> },
  ];
  return (
    <Section title="Text">
      <textarea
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
      <Typeface font={clip.font} weight={clip.weight} onSet={keep} />
      <div className="flex items-center justify-between gap-1">
        <NumberField
          label="Text size"
          glyph="A"
          value={sizeSeen(session, clip)}
          min={4}
          max={2000}
          className="w-20"
          onCommit={(size) => set("Text size", sized(session, clip, size))}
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
