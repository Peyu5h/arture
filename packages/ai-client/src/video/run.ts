import type { Asset, Timeline } from "@arture/video";
import { editTimeline } from "./edit";
import type { Host } from "./host";
import { outline } from "./read";
import { FindSilences, ReadTimeline } from "./schema";
import { heard, pausesOf } from "./sound";
import { secs } from "./units";

const fail = (error: string) => ({ ok: false as const, error });

// the clips whose sound a call is about, so it can be measured before the call runs
export function soundIn(tl: Timeline, id?: string) {
  return [...tl.store.allClips()].flatMap((c) => {
    if (id && c.id !== id) return [];
    const asset = "asset" in c ? tl.store.asset(c.asset) : undefined;
    return heard(c, asset) ? [{ clip: c, asset: asset as Asset }] : [];
  });
}

function silences(tl: Timeline, input: unknown, host: Host) {
  const q = FindSilences.safeParse(input);
  if (!q.success) return fail(q.error.message);
  const { id, ...how } = q.data;
  const clips = soundIn(tl, id);
  if (!clips.length)
    return fail(id ? `${id} is not a clip with sound` : "nothing in this edit has sound");
  const { fps } = tl.store.project;
  const found = clips.map(({ clip, asset }) => {
    const pauses = pausesOf(clip, fps, host, how);
    const total = pauses?.reduce((n, [a, b]) => n + b - a, 0) ?? 0;
    return pauses
      ? { id: clip.id, name: asset.name, pauses, total: secs(total, 1) }
      : { id: clip.id, name: asset.name, error: "its sound could not be read" };
  });
  return { ok: true as const, clips: found };
}

// the agent's tools that need nothing but the timeline and its measured sound
export function runVideoTool(
  tl: Timeline,
  name: string,
  input: unknown,
  host: Host,
  known?: ReadonlySet<string>,
) {
  if (name === "edit_timeline") return editTimeline(tl, input, host, known);
  if (name === "find_silences") return silences(tl, input, host);
  if (name !== "read_timeline") return fail(`there is no tool "${name}"`);
  const q = ReadTimeline.safeParse(input);
  return q.success
    ? { ok: true as const, timeline: outline(tl, host, q.data) }
    : fail(q.error.message);
}
