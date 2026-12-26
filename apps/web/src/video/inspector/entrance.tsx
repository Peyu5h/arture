import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@arture/ui";
import type { LoopType, Motion, MotionType, VisualClip } from "@arture/video";
import { Field, Section } from "../controls";
import type { Session } from "../session";
import { Pick } from "./transition";

const ANY: { value: MotionType; label: string }[] = [
  { value: "fade", label: "Fade" },
  { value: "rise", label: "Rise" },
  { value: "slide", label: "Slide" },
  { value: "pop", label: "Pop" },
  { value: "blur", label: "Blur" },
  { value: "mask", label: "Reveal" },
  { value: "wipe", label: "Wipe" },
];
const WORDS: typeof ANY = [
  { value: "words", label: "Word by word" },
  { value: "type-on", label: "Type on" },
  { value: "typewriter", label: "Typewriter" },
  { value: "track", label: "Letters settle" },
  { value: "count", label: "Count up" },
  { value: "draw", label: "Draw the line" },
];
const LOOPS: { value: LoopType; label: string }[] = [
  { value: "pulse", label: "Pulse" },
  { value: "drift", label: "Drift" },
  { value: "bob", label: "Bob" },
  { value: "sway", label: "Sway" },
  { value: "spin", label: "Spin" },
  { value: "blink", label: "Blink" },
];
const BY = [
  { value: "all", label: "All at once" },
  { value: "line", label: "Line by line" },
  { value: "word", label: "Word by word" },
  { value: "letter", label: "Letter by letter" },
] as const;
const SIDES = [
  { side: "enter", other: "exit", label: "Entrance" },
  { side: "exit", other: "enter", label: "Exit" },
] as const;

// how something comes, goes and moves in between
export function Entrance({ session, clip }: { session: Session; clip: VisualClip }) {
  const { fps } = session.tl.store.project;
  const text = clip.type === "text";
  const set = (label: string, props: Record<string, unknown>) =>
    session.apply(label, [{ op: "update", id: clip.id, props }]);
  return (
    <Section title="Animation">
      {SIDES.map(({ side, other, label }) => {
        const now = clip[side];
        const most = Math.max(1, clip.dur - (clip[other]?.dur ?? 0));
        const change = (next: Partial<Motion> | null) => {
          const all = next && { ...now, ...next };
          set(label, { [side]: all });
          if (!all?.dur || session.player.getState().playing) return;
          // halfway through it, so there is something to see
          const half = Math.floor(all.dur / 2);
          session.player.seek(clip.start + (side === "enter" ? half : clip.dur - 1 - half));
        };
        return (
          <Field key={side} label={label}>
            <Pick
              label={label}
              items={text ? [...ANY, ...WORDS] : ANY}
              value={now?.type}
              dur={Math.min(now?.dur ?? 0, most)}
              most={most}
              fps={fps}
              onSet={change}
            />
            {text && now && ANY.some((m) => m.value === now.type) && (
              <Select
                value={now.by ?? "all"}
                onValueChange={(v) => {
                  const { by: _, ...rest } = now;
                  set(label, { [side]: v === "all" ? rest : { ...rest, by: v } });
                }}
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
          items={LOOPS}
          value={clip.loop?.type}
          dur={clip.loop?.dur ?? 3 * fps}
          most={20 * fps}
          fps={fps}
          onSet={(loop) => set("Loop", { loop })}
        />
      </Field>
    </Section>
  );
}
