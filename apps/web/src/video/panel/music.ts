import { heard, levelsOf, pausesOf } from "@arture/ai-client/video";
import { type ClipOf, endOf } from "@arture/video";
import { BUILT_IN, keysUnder, repeatTo, type Said } from "@arture/video/library";
import { hostOf, listen } from "../ask/host";
import type { Session } from "../session";

type AudioClip = ClipOf<"audio">;

// where the last thing that is seen ends
export function shownUntil({ tl }: Session) {
  const ends = tl.store.tracks("visual").flatMap((t) => tl.store.clips(t.id).at(-1) ?? []);
  return Math.max(0, ...ends.map(endOf));
}

// quieter than this all through is an empty track, not somebody speaking
const FAINT = 10;

// when somebody speaks: the captions say it, or else it is heard in every sound but these
async function said(session: Session, except: ReadonlySet<string>): Promise<Said[]> {
  const { store } = session.tl;
  const { fps } = store.project;
  const lines = store.tracks("caption").flatMap((t) => store.clips(t.id));
  if (lines.length) return lines.map((c) => [c.start, endOf(c)]);
  await listen(session, 60_000);
  const host = hostOf(session);
  const tracks = [...store.tracks("visual"), ...store.tracks("audio")].filter((t) => !t.muted);
  return tracks
    .flatMap((t) => store.clips(t.id))
    .flatMap((c) => {
      if (except.has(c.id) || !("asset" in c) || c.asset.startsWith(BUILT_IN)) return [];
      if (!heard(c, store.asset(c.asset)) || !c.volume) return [];
      if (!levelsOf(c, fps, host)?.some((v) => v > FAINT)) return [];
      const pauses = pausesOf(c, fps, host) ?? [];
      const edges = [c.start, ...pauses.flat().map((s) => Math.round(s * fps)), endOf(c)];
      const spans: Said[] = [];
      for (let i = 0; i < edges.length; i += 2) spans.push([edges[i]!, edges[i + 1]!]);
      return spans.filter(([a, b]) => b > a);
    });
}

const own = (session: Session, clips: readonly { id: string }[]) =>
  clips.flatMap((c) => {
    const now = session.tl.store.clip(c.id);
    return now?.type === "audio" ? [now] : [];
  });

// turns music down while somebody speaks. says whether anybody does
export async function lower(session: Session, clips: readonly AudioClip[]) {
  const talk = await said(session, new Set(clips.map((c) => c.id)));
  const { fps } = session.tl.store.project;
  const ops = own(session, clips).flatMap((c) => {
    const volume = keysUnder(c, talk, fps);
    return volume ? [{ op: "update" as const, id: c.id, props: { keys: { volume } } }] : [];
  });
  if (ops.length) session.apply("Lower under speech", ops);
  return ops.length > 0;
}

export function endAt(session: Session, clips: readonly AudioClip[], until: number) {
  const r = session.apply("Fit to the video", repeatTo(session.tl, clips, until));
  const made = Object.values(r.ids).filter((id) => session.tl.store.clip(id));
  session.tl.select([...clips.map((c) => c.id), ...made]);
}
