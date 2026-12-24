import { cn, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@arture/ui";
import { type Clip, type Ease, eased, keyAt, keyTimes, type Prop, toggled } from "@arture/video";
import { ChevronLeft, ChevronRight, Diamond } from "lucide-react";
import { iconBtn } from "@/editor/toolbar";
import { headIn } from "../playhead";
import type { Session } from "../session";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const EASES: { value: Ease; label: string }[] = [
  { value: "linear", label: "Steady" },
  { value: "in", label: "Ease in" },
  { value: "out", label: "Ease out" },
  { value: "in-out", label: "Ease in and out" },
  { value: "hold", label: "Hold, then jump" },
];

type Props = {
  session: Session;
  clip: Clip;
  // the clip's frame under the playhead
  at: number;
  set: (label: string, p: Partial<Clip>) => void;
};

// filled on a key, outlined in the accent between keys, plain while the value never changes
export function KeyButton({
  session,
  clip,
  at,
  set,
  prop,
  name,
}: Props & { prop: Prop; name: string }) {
  const on = !!keyAt(clip, prop, at);
  const some = !!(clip.keys as Record<string, unknown> | undefined)?.[prop];
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Key for ${name} at the playhead`}
      title={on ? "Remove this key" : "Add a key at the playhead"}
      onClick={() => set(on ? "Remove key" : "Add key", toggled(clip, prop, headIn(session, clip)))}
      className={cn(iconBtn, "size-6 shrink-0", some ? "text-selection" : "text-fg-subtle")}
    >
      <Diamond {...ic} size={10} fill={on ? "currentColor" : "none"} />
    </button>
  );
}

// steps through a clip's keys and says how the value travels from the one under the playhead
export function KeyRow({ session, clip, at, set }: Props) {
  const times = keyTimes(clip).filter((t) => t >= 0 && t < clip.dur);
  if (!times.length) return null;
  const here = Object.values(clip.keys ?? {}).flatMap((l) => l?.find((k) => k.at === at) ?? [])[0];
  const [before, after] = [times.filter((t) => t < at).at(-1), times.find((t) => t > at)];
  const go = (to: number | undefined) => to !== undefined && session.player.seek(clip.start + to);
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Previous key"
        disabled={before === undefined}
        onClick={() => go(before)}
        className={cn(iconBtn, "size-7 shrink-0")}
      >
        <ChevronLeft {...ic} />
      </button>
      <Select
        value={here?.ease ?? ""}
        disabled={!here}
        onValueChange={(v) => set("Ease", eased(clip, at, v as Ease))}
      >
        <SelectTrigger aria-label="Motion from this key to the next">
          <SelectValue placeholder="Between keys" />
        </SelectTrigger>
        <SelectContent>
          {EASES.map((e) => (
            <SelectItem key={e.value} value={e.value}>
              {e.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <button
        type="button"
        aria-label="Next key"
        disabled={after === undefined}
        onClick={() => go(after)}
        className={cn(iconBtn, "size-7 shrink-0")}
      >
        <ChevronRight {...ic} />
      </button>
    </div>
  );
}
