import type { ClipOf, TextMotionType } from "@arture/video";
import { Field, Section } from "../controls";
import type { Session } from "../session";
import { Pick } from "./transition";

const MOTIONS: { value: TextMotionType; label: string }[] = [
  { value: "fade", label: "Fade" },
  { value: "rise", label: "Rise" },
  { value: "type-on", label: "Type on" },
  { value: "words", label: "Word by word" },
  { value: "pop", label: "Pop" },
];
const SIDES = [
  { side: "enter", other: "exit", label: "Entrance" },
  { side: "exit", other: "enter", label: "Exit" },
] as const;

// how words come and go
export function Entrance({ session, clip }: { session: Session; clip: ClipOf<"text"> }) {
  const { fps } = session.tl.store.project;
  return (
    <Section title="Animation">
      {SIDES.map(({ side, other, label }) => {
        const now = clip[side];
        const most = Math.max(1, clip.dur - (clip[other]?.dur ?? 0));
        return (
          <Field key={side} label={label}>
            <Pick
              label={label}
              items={MOTIONS}
              value={now?.type}
              dur={Math.min(now?.dur ?? 0, most)}
              most={most}
              fps={fps}
              onSet={(next) => {
                session.apply(label, [{ op: "update", id: clip.id, props: { [side]: next } }]);
                if (!next || session.player.getState().playing) return;
                // halfway through it, so there is something to see
                const half = Math.floor(next.dur / 2);
                session.player.seek(clip.start + (side === "enter" ? half : clip.dur - 1 - half));
              }}
            />
          </Field>
        );
      })}
    </Section>
  );
}
