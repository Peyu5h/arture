import { type Clip, HEARD_UP_TO, isVisual, valueAt } from "@arture/video";
import { Section, Slider } from "../controls";
import { useHeadIn } from "../playhead";
import type { Session } from "../session";
import type { Edit } from "./edit";
import { KeyButton, KeyRow } from "./keys";

export function Sound({ session, clip, live, set }: Edit & { session: Session; clip: Clip }) {
  const at = useHeadIn(session, clip);
  return (
    <Section title="Sound">
      <div className="flex items-center">
        <Slider
          label="Volume"
          value={Math.round(valueAt(clip, "volume", at) * 100)}
          max={200}
          unit="%"
          onLive={(v) => live({ volume: v / 100 })}
          onCommit={(v) => set("Volume", { volume: v / 100 })}
        />
        <KeyButton session={session} clip={clip} at={at} set={set} prop="volume" name="volume" />
      </div>
      {"speed" in clip && clip.speed > HEARD_UP_TO && (
        <p className="px-2 text-fg-muted text-xs">Silent above {HEARD_UP_TO}× speed.</p>
      )}
      {!isVisual(clip) && <KeyRow session={session} clip={clip} at={at} set={set} />}
    </Section>
  );
}
