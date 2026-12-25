import { NumberField } from "@arture/ui";
import { type Prop, type VisualClip, valueAt } from "@arture/video";
import { RotateCw, Scaling } from "lucide-react";
import type { ReactNode } from "react";
import { Section, Slider } from "../controls";
import { useHeadIn } from "../playhead";
import type { Session } from "../session";
import { BlendPick } from "./edges";
import type { Edit } from "./edit";
import { KeyButton, KeyRow } from "./keys";

const ic = { size: 12, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

export function Placement({
  session,
  clip,
  live,
  set,
}: Edit & {
  session: Session;
  clip: VisualClip;
}) {
  const at = useHeadIn(session, clip);
  const key = { session, clip, at, set };
  const field = (
    prop: Prop,
    name: string,
    label: string,
    glyph: ReactNode,
    {
      by = 1,
      min,
      max,
      done = "Move",
    }: { by?: number; min?: number; max?: number; done?: string } = {},
  ) => (
    <div className="flex items-center" title={label}>
      <NumberField
        label={label}
        glyph={glyph}
        value={valueAt(clip, prop, at) * by}
        {...(min !== undefined && { min })}
        {...(max !== undefined && { max })}
        className="min-w-0 flex-1 pr-0"
        onCommit={(v) => set(done, { [prop]: v / by })}
      />
      <KeyButton {...key} prop={prop} name={name} />
    </div>
  );
  return (
    <Section title="Position">
      <div className="grid grid-cols-2 gap-1">
        {field("x", "X", "X", "X")}
        {field("y", "Y", "Y", "Y")}
        {field("scale", "size", "Size, in percent", <Scaling {...ic} />, {
          by: 100,
          min: 2,
          max: 2000,
          done: "Resize",
        })}
        {field("rotation", "rotation", "Rotation, in degrees", <RotateCw {...ic} />, {
          done: "Rotate",
        })}
      </div>
      <div className="flex items-center">
        <Slider
          label="Opacity"
          value={Math.round(valueAt(clip, "opacity", at) * 100)}
          max={100}
          unit="%"
          onLive={(v) => live({ opacity: v / 100 })}
          onCommit={(v) => set("Opacity", { opacity: v / 100 })}
        />
        <KeyButton {...key} prop="opacity" name="opacity" />
      </div>
      <KeyRow {...key} />
      <div className="flex items-center gap-2 pl-2 text-xs [&>button]:flex-1">
        <span className="w-16 shrink-0 text-fg-muted">Blend</span>
        <BlendPick value={clip.blend} onSet={(blend) => set("Blend", { blend })} />
      </div>
    </Section>
  );
}
