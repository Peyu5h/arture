import { Button } from "@arture/ui";
import { type Clip, HEARD_UP_TO, isVisual, valueAt } from "@arture/video";
import { useState } from "react";
import { cleanUp, isClean } from "../clean-up";
import { type Ctx, command } from "../commands";
import { Section, Slider } from "../controls";
import { useHeadIn } from "../playhead";
import type { Edit } from "./edit";
import { KeyButton, KeyRow } from "./keys";

export function Sound({ ctx, clip, live, set }: Edit & { ctx: Ctx; clip: Clip }) {
  const { session } = ctx;
  const detach = command("detach");
  const at = useHeadIn(session, clip);
  const [busy, setBusy] = useState(false);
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
      {"ramp" in clip && clip.ramp && (
        <p className="px-2 text-fg-muted text-xs">Silent while the speed changes.</p>
      )}
      {!isVisual(clip) && <KeyRow session={session} clip={clip} at={at} set={set} />}
      {"in" in clip && (
        <label className="flex h-7 items-center gap-2 px-2 text-xs">
          <input
            type="checkbox"
            checked={isClean(session, clip.asset)}
            onChange={(e) => void cleanUp(session, clip, e.target.checked)}
            className="size-3.5 accent-fg"
          />
          Take out the noise
        </label>
      )}
      {"in" in clip && !("still" in clip && clip.still) && (
        <Button
          className="w-full"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void import("../pauses")
              .then((m) => m.cutPauses(session, clip))
              .finally(() => setBusy(false));
          }}
        >
          {busy ? "Listening" : "Cut out the pauses"}
        </Button>
      )}
      {detach.when!(ctx) && (
        <Button className="w-full" onClick={() => detach.run(ctx)}>
          {detach.label}
        </Button>
      )}
    </Section>
  );
}
