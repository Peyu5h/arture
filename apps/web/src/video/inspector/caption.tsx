import { cn, NumberField, SegmentedControl } from "@arture/ui";
import { type CaptionClip, type CaptionLook, type CaptionStyle, usualStyle } from "@arture/video";
import { useId } from "react";
import { ColorRow, Field, Section, Slider } from "../controls";
import type { Session } from "../session";
import { Typeface } from "./typeface";

const LOOKS: { value: CaptionLook; label: string }[] = [
  { value: "plain", label: "Plain" },
  { value: "boxed", label: "Boxed" },
  { value: "big", label: "Big" },
  { value: "one-word", label: "One word" },
  { value: "highlight", label: "Marker" },
];
const PLACES = [
  { value: "0", label: "Top" },
  { value: "0.5", label: "Middle" },
  { value: "0.8", label: "Lower" },
  { value: "1", label: "Bottom" },
];

// how every caption looks, and whether this one sits where the others do
export function CaptionProps({ session, clip }: { session: Session; clip: CaptionClip }) {
  const { project, tracks } = session.cut();
  const s = tracks.find((t) => t.id === clip.trackId)?.style ?? usualStyle(project);
  const live = (captions: Partial<CaptionStyle>) => session.show({ captions });
  const set = (label: string, props: Partial<CaptionStyle>) =>
    void session.apply(label, [{ op: "caption_style", props }]);
  const own = clip.x !== undefined || clip.y !== undefined;
  return (
    <>
      <Section title="All captions">
        <Looks value={s.look} onSet={(look) => set("Caption look", { look })} />
        <Typeface font={s.font} weight={s.weight} onSet={set} />
        <div className="grid grid-cols-2 gap-1">
          <NumberField
            label="Text size"
            glyph="A"
            value={s.size}
            min={4}
            max={2000}
            onCommit={(size) => set("Text size", { size })}
          />
          <ColorRow
            label="Colour"
            value={s.color}
            onLive={(color) => live({ color })}
            onCommit={(color) => set("Colour", { color })}
          />
        </div>
        {s.look === "boxed" && (
          <Field label="Box">
            <ColorRow
              label="Box colour"
              value={s.box}
              // the picker knows nothing of see-through colours, so that part is kept
              onLive={(c) => live({ box: c + s.box.slice(7) })}
              onCommit={(c) => set("Box colour", { box: c + s.box.slice(7) })}
            />
          </Field>
        )}
        {s.look === "highlight" && (
          <Field label="Behind the word being said">
            <ColorRow
              label="Marker colour"
              value={s.accent}
              onLive={(accent) => live({ accent })}
              onCommit={(accent) => set("Marker colour", { accent })}
            />
          </Field>
        )}
      </Section>
      <Section title="Place">
        <SegmentedControl
          label="Place"
          items={PLACES}
          value={String((own ? clip.y : s.y) ?? s.y)}
          onChange={(v) => {
            const y = Number(v);
            if (own) session.apply("Move caption", [{ op: "update", id: clip.id, props: { y } }]);
            else set("Move captions", { y, x: 0.5 });
          }}
          className="w-full [&>*]:flex-1"
        />
        <Slider
          label="Margin"
          value={Math.round(s.margin * 100)}
          max={30}
          unit="%"
          onLive={(v) => live({ margin: v / 100 })}
          onCommit={(v) => set("Safe margin", { margin: v / 100 })}
        />
        <label className="flex h-7 items-center gap-2 px-2 text-xs">
          <input
            type="checkbox"
            checked={own}
            onChange={(e) =>
              session.apply("Place of its own", [
                {
                  op: "update",
                  id: clip.id,
                  props: e.target.checked ? { x: s.x, y: s.y } : { x: null, y: null },
                },
              ])
            }
            className="size-3.5 accent-(--brand)"
          />
          Only this line has its own place
        </label>
      </Section>
    </>
  );
}

function Looks({ value, onSet }: { value: CaptionLook; onSet: (l: CaptionLook) => void }) {
  const name = useId();
  return (
    <fieldset className="grid grid-cols-5 gap-1">
      <legend className="sr-only">Look</legend>
      {LOOKS.map((l) => (
        <label key={l.value} className="group min-w-0 text-center">
          <input
            type="radio"
            name={name}
            value={l.value}
            checked={value === l.value}
            onChange={() => onSet(l.value)}
            aria-label={l.label}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="grid h-9 place-items-center overflow-hidden rounded-sm border border-border-strong bg-neutral-600 font-bold text-[10px] text-white leading-none group-hover:border-border-control peer-checked:border-fg peer-checked:ring-1 peer-checked:ring-fg peer-focus-visible:outline-2 peer-focus-visible:outline-ring peer-focus-visible:outline-offset-2"
          >
            <Sample look={l.value} />
          </span>
          <span
            aria-hidden
            className={cn(
              "mt-1 block truncate text-[10px] text-fg-muted",
              value === l.value && "text-fg",
            )}
          >
            {l.label}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function Sample({ look }: { look: CaptionLook }) {
  if (look === "big") return <span className="text-[15px]">SO IT</span>;
  if (look === "one-word") return <span className="text-[15px]">it</span>;
  if (look === "boxed")
    return <span className="rounded-[2px] bg-black/75 px-1 py-0.5">So it is</span>;
  if (look === "highlight")
    return (
      <span>
        So <span className="rounded-[2px] bg-[#ffd400] px-0.5 py-px text-[#111]">it</span> is
      </span>
    );
  return <span>So it is</span>;
}
