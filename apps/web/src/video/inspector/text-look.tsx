import { NumberField } from "@arture/ui";
import type { ClipOf } from "@arture/video";
import { ColorRow, Section, Slider } from "../controls";
import type { Edit } from "./edit";

type Text = ClipOf<"text">;
const OUTLINE = { color: "#111113", width: 0.05 };
const SHADOW = { color: "#00000080", x: 0, y: 0.04, blur: 0.25 };
const MARK = { type: "highlight", color: "#ffe14d", ink: "#111113" } as const;

// finer looks of a text; lengths are kept as parts of the letter size and shown as percent
export function TextLook({ clip, live, set }: Edit & { clip: Text }) {
  const { outline, shadow, mark } = clip;
  const part = (
    label: string,
    value: number,
    max: number,
    props: (v: number) => Partial<Text>,
    min = 0,
  ) => (
    <Slider
      label={label}
      value={Math.round(value * 100)}
      min={min}
      max={max}
      onLive={(v) => live(props(v / 100))}
      onCommit={(v) => set(label, props(v / 100))}
    />
  );
  return (
    <Section title="Look">
      <div className="grid grid-cols-2">
        <Check label="Capitals" on={!!clip.caps} onChange={(caps) => set("Capitals", { caps })} />
        <Check label="Italic" on={!!clip.italic} onChange={(italic) => set("Italic", { italic })} />
      </div>
      {part("Letters", clip.spacing ?? 0, 60, (spacing) => ({ spacing }), -10)}
      {part("Lines", clip.lineHeight ?? 1.15, 220, (lineHeight) => ({ lineHeight }), 80)}
      {clip.background && (
        <>
          {part("Corners", clip.radius ?? 0.12, 100, (radius) => ({ radius }))}
          {part("Padding", clip.pad ?? 0.32, 150, (pad) => ({ pad }))}
        </>
      )}
      <Check
        label="Outline"
        on={!!outline}
        onChange={(on) => set("Outline", { outline: on ? OUTLINE : (null as never) })}
      />
      {outline && (
        <div className="flex items-center">
          <ColorRow
            label="Outline colour"
            value={outline.color}
            onLive={(color) => live({ outline: { ...outline, color } })}
            onCommit={(color) => set("Outline", { outline: { ...outline, color } })}
          />
          <NumberField
            label="Outline width, percent of the letters"
            value={Math.round(outline.width * 1000) / 10}
            min={0.5}
            max={20}
            step={0.5}
            className="ml-auto w-16"
            onCommit={(v) => set("Outline", { outline: { ...outline, width: v / 100 } })}
          />
        </div>
      )}
      <Check
        label="Shadow"
        on={!!shadow}
        onChange={(on) => set("Shadow", { shadow: on ? SHADOW : (null as never) })}
      />
      <Check
        label="Mark words"
        on={!!mark}
        onChange={(on) => set("Mark", { mark: on ? MARK : (null as never) })}
      />
      {mark && (
        <div className="flex items-center gap-1">
          <ColorRow
            label="Mark colour"
            value={mark.color}
            onLive={(color) => live({ mark: { ...mark, color } })}
            onCommit={(color) => set("Mark", { mark: { ...mark, color } })}
          />
          <input
            aria-label="Words to mark"
            placeholder="All of them"
            defaultValue={mark.on ?? ""}
            maxLength={200}
            onBlur={(e) => {
              const { on: _, ...rest } = mark;
              const on = e.target.value.trim();
              set("Mark", { mark: on ? { ...rest, on } : rest });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            className="h-7 min-w-0 flex-1 rounded-sm border border-border-strong bg-surface px-2 text-xs outline-none hover:border-border-control focus:border-ring"
          />
        </div>
      )}
    </Section>
  );
}

function Check({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex h-7 items-center gap-2 px-2 text-xs">
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => onChange(e.target.checked)}
        className="size-3.5 accent-(--brand)"
      />
      {label}
    </label>
  );
}
