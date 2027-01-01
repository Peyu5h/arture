import { Button, toast } from "@arture/ui";
import { type Clip, type ClipOf, endOf } from "@arture/video";
import { Trash2, Ungroup } from "lucide-react";
import { useState } from "react";
import { cutToBeat, showBeats } from "../beats";
import { type Ctx, command } from "../commands";
import { Section, Slider } from "../controls";
import { endAt, lower, shownUntil } from "./music";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

// music as one thing, however many parts it is repeated in
export function MusicProps({ ctx, clips }: { ctx: Ctx; clips: Clip[] }) {
  const { session } = ctx;
  const [busy, setBusy] = useState(false);
  const [finding, setFinding] = useState(false);
  const all = clips.filter((c): c is ClipOf<"audio"> => c.type === "audio");
  const parts = [...all].sort((a, b) => a.start - b.start);
  const first = parts[0]!;
  const end = endOf(parts.at(-1)!);
  const until = shownUntil(session);
  const lowered = parts.some((c) => c.keys?.volume);
  const many = parts.length > 1;
  const beaten = parts.some((c) => c.beats);

  // what is turned down under speech keeps its share of the new volume
  const at = (volume: number) =>
    parts.map((c): [string, Partial<Clip>] => {
      const k = c.volume ? volume / c.volume : 0;
      const keys = c.keys?.volume?.map((x) => ({ ...x, value: Math.min(2, x.value * k) }));
      return [c.id, { volume, ...(keys && k && { keys: { volume: keys } }) }];
    });
  const set = (label: string, list: [string, Record<string, unknown>][]) =>
    session.apply(
      label,
      list.map(([id, props]) => ({ op: "update", id, props })),
    );
  const under = async (on: boolean) => {
    if (!on)
      return void set(
        "Same volume throughout",
        parts.map((c) => [c.id, { keys: null }]),
      );
    setBusy(true);
    const some = await lower(session, parts).finally(() => setBusy(false));
    if (!some)
      toast("Nobody speaks during this", {
        description: "It gets quieter when there are captions, or a voice in another clip.",
      });
  };
  const onBeats = async (on: boolean) => {
    setFinding(true);
    await showBeats(session, parts, on).finally(() => setFinding(false));
  };
  return (
    <Section title={many ? (session.tl.store.asset(first.asset)?.name ?? "Music") : "Music"}>
      {many && (
        <Slider
          label="Volume"
          value={Math.round(first.volume * 100)}
          max={200}
          unit="%"
          onLive={(v) => session.show({ clips: new Map(at(v / 100)) })}
          onCommit={(v) => set("Volume", at(v / 100))}
        />
      )}
      <label className="flex h-7 items-center gap-2 px-2 text-xs">
        <input
          type="checkbox"
          checked={lowered}
          disabled={busy}
          onChange={(e) => void under(e.target.checked)}
          className="size-3.5 accent-fg"
        />
        {busy ? "Listening for speech" : "Lower under speech"}
      </label>
      <label className="flex h-7 items-center gap-2 px-2 text-xs">
        <input
          type="checkbox"
          checked={beaten}
          disabled={finding}
          onChange={(e) => void onBeats(e.target.checked)}
          className="size-3.5 accent-fg"
        />
        {finding ? "Finding the beat" : "Show the beat"}
      </label>
      {beaten && (
        <Button className="w-full" onClick={() => cutToBeat(session)}>
          Cut the shots to the beat
        </Button>
      )}
      <Button
        className="w-full"
        disabled={until <= first.start || until === end}
        onClick={() => endAt(session, parts, until)}
      >
        {until > end ? "Repeat to the end of the video" : "End with the video"}
      </Button>
      {many && (
        <div className="grid grid-cols-2 gap-2">
          <Button
            title="Edit its parts one by one"
            onClick={() =>
              set(
                "Ungroup",
                parts.map((c) => [c.id, { group: null }]),
              )
            }
          >
            <Ungroup {...ic} />
            Ungroup
          </Button>
          <Button onClick={() => command("delete").run(ctx)}>
            <Trash2 {...ic} />
            Delete
          </Button>
        </div>
      )}
    </Section>
  );
}
