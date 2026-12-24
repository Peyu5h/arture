import {
  NumberField,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@arture/ui";
import type { Clip } from "@arture/video";
import { Clock } from "lucide-react";
import { Section } from "../controls";
import type { Session } from "../session";
import { cutOf, setTransition, TRANSITIONS } from "../transitions";

const NONE = "none";

// how this clip takes over from the one it touches
export function TransitionProps({ session, clip }: { session: Session; clip: Clip }) {
  const cut = cutOf(session, clip);
  if (!cut) return null;
  const { join, most } = cut;
  const { fps } = session.tl.store.project;
  return (
    <Section title="Transition from the clip before">
      <Pick
        label="Transition"
        items={TRANSITIONS}
        value={join?.type}
        dur={join?.dur}
        most={most}
        fps={fps}
        onSet={(next) => setTransition(session, clip, next)}
      />
    </Section>
  );
}

// a kind of motion, or none, and how long it takes
export function Pick<T extends string>({
  label,
  items,
  value,
  dur = 0,
  most,
  fps,
  onSet,
}: {
  label: string;
  items: readonly { value: T; label: string }[];
  value: T | undefined;
  dur?: number | undefined;
  most: number;
  fps: number;
  onSet: (next: { type: T; dur: number } | null) => void;
}) {
  return (
    <div className="grid grid-cols-[1fr_84px] gap-1">
      <Select
        value={value ?? NONE}
        onValueChange={(v) =>
          onSet(
            v === NONE ? null : { type: v as T, dur: dur || Math.min(most, Math.round(fps / 2)) },
          )
        }
      >
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>None</SelectItem>
          {items.map((t) => (
            <SelectItem key={t.value} value={t.value}>
              {t.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {value && (
        <NumberField
          label={`${label} length, in seconds`}
          glyph={<Clock size={12} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />}
          value={dur / fps}
          step={0.1}
          min={1 / fps}
          max={most / fps}
          onCommit={(s) => onSet({ type: value, dur: Math.max(1, Math.round(s * fps)) })}
        />
      )}
    </div>
  );
}
