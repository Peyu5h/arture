import { Button, NumberField } from "@arture/ui";
import { type Project, type Prop, type VisualClip, valueAt } from "@arture/video";
import { RotateCw, Scaling } from "lucide-react";
import type { ReactNode } from "react";
import { Section, Slider } from "../controls";
import { useHeadIn } from "../playhead";
import type { Session } from "../session";
import type { Edit } from "./edit";
import { KeyButton, KeyRow } from "./keys";

const ic = { size: 12, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

export function Placement({
  session,
  clip,
  project,
  source,
  live,
  set,
}: Edit & {
  session: Session;
  clip: VisualClip;
  project: Project;
  source: { w: number; h: number } | undefined;
}) {
  const at = useHeadIn(session, clip);
  const wide = source ? source.w / source.h / (project.w / project.h) : 1;
  const fill = Math.round(Math.max(wide, 1 / wide) * 1000) / 1000;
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
      {source && (
        <div className="grid grid-cols-2 gap-1">
          <Button onClick={() => set("Fit", { x: 0, y: 0, scale: 1 })}>Fit</Button>
          <Button onClick={() => set("Fill", { x: 0, y: 0, scale: fill })}>Fill</Button>
        </div>
      )}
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
    </Section>
  );
}
