import type { TimelineOpInput } from "../model/ops";
import { isFree } from "../model/place";
import { Clip, type Cut, PROJECT_ID, Project } from "../model/schema";
import type { Timeline } from "../model/timeline";
import { clipOf, type Frame, kitOf, type Made, rows } from "./kit";
import type { Title } from "./titles";

export const lengthIn = (t: Pick<Title, "seconds">, fps: number) => Math.round(t.seconds * fps);

export interface Put {
  start: number;
  dur?: number | undefined;
  // instead of the sample words, in the order they are listed
  words?: readonly string[] | undefined;
  // where on the picture, in px from its middle
  at?: { x: number; y: number } | undefined;
}

// the different texts of a title; the same words used twice are changed together
export const wordsOf = (parts: readonly Made[]) => [
  ...new Set(parts.flatMap((p) => (p.type === "text" ? [String(p.props.text)] : []))),
];

export function partsOf(title: Title, project: Frame, o: Omit<Put, "start"> = {}): Made[] {
  const kit = kitOf(project);
  const dur = Math.max(1, o.dur ?? lengthIn(title, project.fps));
  const made = title.parts(kit).map((p) => clipOf(p, kit, dur, project.fps));
  const own = wordsOf(made);
  // the first words are what a title is held by
  const first = made.find((m) => m.type === "text")?.props as { x: number; y: number };
  const by = o.at && !title.whole ? { x: o.at.x - first.x, y: o.at.y - first.y } : { x: 0, y: 0 };
  return made.map((m) => {
    const said = m.type === "text" ? o.words?.[own.indexOf(String(m.props.text))] : undefined;
    const [x, y] = [Number(m.props.x) + by.x, Number(m.props.y) + by.y].map(Math.round);
    return { ...m, props: { ...m.props, x, y, ...(said && { text: said }) } };
  });
}

// a moment when all of it has come in, as far as it ever is all there at once
export const settled = (parts: readonly Made[]) => {
  const ins = parts.map((p) => p.start + ((p.props.enter as { dur?: number })?.dur ?? 0));
  const end = Math.max(...parts.map((p) => p.start + p.dur));
  return Math.min(Math.max(...ins), Math.floor(end / 2));
};

// free rows in front of all that is shown in that time, made where there are too few
export function rowsFor(tl: Timeline, n: number, start: number, dur: number) {
  const tracks = tl.store.tracks("visual");
  const last = tracks.findLastIndex((t) => !isFree(tl.store.clips(t.id), start, dur));
  const ids = tracks.slice(Math.max(1, last + 1), Math.max(1, last + 1) + n).map((t) => t.id);
  const ops: TimelineOpInput[] = [];
  while (ids.length < n) {
    const as = `tmp_row${ids.length}`;
    ops.push({ op: "add_track", as, kind: "visual" });
    ids.push(as);
  }
  return { ids, ops };
}

// each list of parts as one group of clips, in ops that are one step to undo
export function writeGroups(
  tl: Timeline,
  groups: readonly (readonly Made[])[],
  start: number,
): TimelineOpInput[] {
  const parts = groups.flatMap((g) => {
    const group = g.length > 1 ? tl.newId() : undefined;
    return g.map((p) => (group ? { ...p, props: { ...p.props, group } } : p));
  });
  const own = rows(parts);
  const end = Math.max(...parts.map((p) => p.start + p.dur));
  const { ids, ops } = rowsFor(tl, Math.max(...own) + 1, start, end);
  parts.forEach((p, i) => {
    ops.push({
      op: "add",
      as: `tmp_part${i}`,
      type: p.type,
      trackId: ids[own[i]!]!,
      start: start + p.start,
      dur: p.dur,
      props: p.props,
    });
  });
  return ops;
}
export const writeParts = (tl: Timeline, parts: readonly Made[], start: number) =>
  writeGroups(tl, [parts], start);

export const writeTitle = (tl: Timeline, title: Title, put: Put) =>
  writeParts(tl, partsOf(title, tl.store.project, put), put.start);

// parts on their own, for showing them where there is no timeline
export function cutOf(parts: readonly Made[], project: Frame, background = "#26282c"): Cut {
  const own = rows(parts);
  const tracks: Cut["tracks"] = own.length
    ? Array.from({ length: Math.max(...own) + 1 }, (_, i) => ({
        id: `r${i}`,
        type: "track" as const,
        kind: "visual" as const,
        index: "",
        muted: false,
        hidden: false,
        clips: parts.flatMap((p, k) =>
          own[k] === i
            ? [
                Clip.parse({
                  ...p.props,
                  id: `p${k}`,
                  type: p.type,
                  trackId: `r${i}`,
                  start: p.start,
                  dur: p.dur,
                }),
              ]
            : [],
        ),
      }))
    : [];
  return {
    project: Project.parse({ ...project, id: PROJECT_ID, type: "project", background }),
    tracks,
    assets: {},
  };
}
