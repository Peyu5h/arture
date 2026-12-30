import {
  Button,
  SegmentedControl,
  type SegmentedItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@arture/ui";
import { MotionType, type Side, type VisualClip } from "@arture/video";
import { KINDS, LOOPS, SPOKEN } from "@arture/video/library";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { Field, Section } from "../controls";
import { most, setLoop, setMotion } from "../motions";
import type { Session } from "../session";
import { Pick } from "./transition";

const all = MotionType.options.map((value) => ({ value, label: KINDS[value].label }));
const ANY = all.filter((m) => !SPOKEN.has(m.value));
const ROUNDS = LOOPS.map((l) => ({ value: l.type, label: l.name }));
const BY = [
  { value: "all", label: "All at once" },
  { value: "line", label: "Line by line" },
  { value: "word", label: "Word by word" },
  { value: "letter", label: "Letter by letter" },
] as const;
const ENDS = [
  { side: "enter", label: "Entrance", where: "comes from" },
  { side: "exit", label: "Exit", where: "leaves to" },
] as const;
const ic = { size: 13, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const ARROWS: Record<Side, SegmentedItem<Side>> = {
  left: { value: "left", label: "Left", icon: <ArrowLeft {...ic} /> },
  right: { value: "right", label: "Right", icon: <ArrowRight {...ic} /> },
  up: { value: "up", label: "Top", icon: <ArrowUp {...ic} /> },
  down: { value: "down", label: "Bottom", icon: <ArrowDown {...ic} /> },
};

// how something comes, goes and moves in between
export function Entrance({
  session,
  clip,
  onMore,
}: {
  session: Session;
  clip: VisualClip;
  onMore: () => void;
}) {
  const { fps } = session.tl.store.project;
  const text = clip.type === "text";
  return (
    <Section title="Animation">
      {ENDS.map(({ side, label, where }) => {
        const now = clip[side];
        const room = most(clip, side);
        const sides = now && KINDS[now.type].sides;
        return (
          <Field key={side} label={label}>
            <Pick
              label={label}
              items={text ? all : ANY}
              value={now?.type}
              dur={Math.min(now?.dur ?? 0, room)}
              most={room}
              fps={fps}
              onSet={(next) => setMotion(session, [clip], side, next)}
            />
            {sides && (
              <SegmentedControl
                label={`Side it ${where}`}
                items={sides.map((s) => ARROWS[s])}
                value={now.from ?? sides[0]}
                onChange={(from) => setMotion(session, [clip], side, { from })}
                className="mt-1 flex w-full [&>*]:flex-1"
              />
            )}
            {text && now && !SPOKEN.has(now.type) && (
              <Select
                value={now.by ?? "all"}
                onValueChange={(v) =>
                  setMotion(session, [clip], side, {
                    by: BY.find((b) => b.value === v && v !== "all")?.value as "word" | undefined,
                  })
                }
              >
                <SelectTrigger aria-label={`${label}, in what order`} className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BY.map((b) => (
                    <SelectItem key={b.value} value={b.value}>
                      {b.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
        );
      })}
      <Field label="Loop">
        <Pick
          label="Loop"
          items={ROUNDS}
          value={clip.loop?.type}
          dur={clip.loop?.dur ?? 3 * fps}
          most={60 * fps}
          fps={fps}
          onSet={(loop) => setLoop(session, [clip], loop)}
        />
      </Field>
      <Button className="w-full" onClick={onMore}>
        See them move
      </Button>
    </Section>
  );
}
