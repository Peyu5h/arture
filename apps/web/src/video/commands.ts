import { type Asset, type Clip, endOf, type TimelineOpInput } from "@arture/video";
import {
  ArrowLeftToLine,
  ArrowRightToLine,
  Copy,
  CopyPlus,
  Download,
  type LucideIcon,
  Magnet,
  Maximize,
  Redo2,
  Repeat,
  Scissors,
  SquareSplitHorizontal,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { reveal } from "./add-media";
import type { Session } from "./session";
import type { TimelineView } from "./timeline/view";

export interface Ctx {
  session: Session;
  view: TimelineView;
  openExport: () => void;
}

export interface Command {
  id: string;
  label: string;
  group: "Playback" | "Edit" | "View" | "File";
  keys?: string;
  icon?: LucideIcon;
  danger?: boolean;
  when?: (c: Ctx) => boolean;
  run: (c: Ctx) => void;
}

const some = (c: Ctx) => c.session.tl.selected.length > 0;
const chosen = ({ session }: Ctx) =>
  session.tl.selected.flatMap((id) => session.tl.store.clip(id) ?? []);

// the selected clips under the playhead, or else the main footage there
function under(c: Ctx): Clip[] {
  const { tl, player } = c.session;
  const f = player.frame;
  const inside = (x: Clip) => x.start < f && f < endOf(x);
  const picked = chosen(c).filter(inside);
  if (picked.length) return picked;
  const hit = [...tl.store.tracks("visual"), ...tl.store.tracks("audio")]
    .map((t) => tl.store.clips(t.id).find(inside))
    .find((x) => x);
  return hit ? [hit] : [];
}

function split(c: Ctx) {
  const { session } = c;
  const at = session.player.frame;
  const r = session.apply(
    "Split",
    under(c).map((x, i) => ({ op: "split", id: x.id, at, as: `tmp_${i}` })),
  );
  const made = Object.values(r.ids);
  if (made.length) session.tl.select(made);
}

function trimTo(c: Ctx, edge: "start" | "end") {
  const { session } = c;
  const at = session.player.frame;
  const clips = under(c);
  session.apply(
    "Trim",
    clips.map((x) => ({ op: "trim", id: x.id, edge, to: at, ripple: true })),
  );
  if (edge === "start" && clips[0]) session.player.seek(clips[0].start);
}

// removing footage closes up the main track, so cutting out a mistake does not leave black
const mainTrack = (c: Ctx) => c.session.tl.store.tracks("visual")[0]?.id;
function remove(c: Ctx, keepGap = false) {
  const main = mainTrack(c);
  c.session.apply(
    "Delete",
    chosen(c).map((x) => ({
      op: "delete",
      id: x.id,
      ripple: !keepGap && x.trackId === main,
    })),
  );
}

let copied: { clips: Clip[]; assets: Asset[] } | null = null;
function copy(c: Ctx) {
  const clips = chosen(c);
  if (!clips.length) return;
  const ids = new Set(clips.flatMap((x) => ("asset" in x ? [x.asset] : [])));
  copied = { clips, assets: c.session.tl.store.assets().filter((a) => ids.has(a.id)) };
}

export function paste({ session }: Ctx) {
  if (!copied) return;
  const { store } = session.tl;
  const from = Math.min(...copied.clips.map((c) => c.start));
  const at = session.player.frame;
  const ops: TimelineOpInput[] = copied.assets.map((asset) => ({ op: "add_asset", asset }));
  copied.clips.forEach(({ id: _, type, trackId, start, dur, ...props }, i) => {
    const to = at + start - from;
    const free =
      store.track(trackId) &&
      store.clips(trackId).every((o) => endOf(o) <= to || o.start >= to + dur);
    ops.push({
      op: "add",
      as: `tmp_${i}`,
      type,
      start: to,
      dur,
      props,
      ...(free && { trackId }),
    });
  });
  reveal(session, Object.values(session.apply("Paste", ops).ids));
}

// the cuts on either side, for stepping through an edit
function jump({ session }: Ctx, dir: 1 | -1) {
  const f = session.player.frame;
  const edges = [0, ...[...session.tl.store.allClips()].flatMap((c) => [c.start, endOf(c)])];
  const next = dir > 0 ? edges.filter((e) => e > f) : edges.filter((e) => e < f);
  if (next.length) session.player.seek(dir > 0 ? Math.min(...next) : Math.max(...next));
}

const step = (id: string, label: string, keys: string, by: (c: Ctx) => number): Command => ({
  id,
  label,
  group: "Playback",
  keys,
  run: (c) => c.session.player.step(by(c)),
});

export const COMMANDS: Command[] = [
  {
    id: "play",
    label: "Play or pause",
    group: "Playback",
    keys: "Space",
    run: (c) => c.session.player.toggle(),
  },
  step("back", "Back one frame", "Left", () => -1),
  step("forward", "Forward one frame", "Right", () => 1),
  step("back-second", "Back one second", "Shift Left", (c) => -c.session.tl.store.project.fps),
  step(
    "forward-second",
    "Forward one second",
    "Shift Right",
    (c) => c.session.tl.store.project.fps,
  ),
  {
    id: "previous",
    label: "Previous cut",
    group: "Playback",
    keys: "Up",
    run: (c) => jump(c, -1),
  },
  { id: "next", label: "Next cut", group: "Playback", keys: "Down", run: (c) => jump(c, 1) },
  {
    id: "start",
    label: "Go to the start",
    group: "Playback",
    keys: "Home",
    run: (c) => c.session.player.seek(0),
  },
  {
    id: "end",
    label: "Go to the end",
    group: "Playback",
    keys: "End",
    run: (c) => c.session.player.seek(c.session.player.end),
  },
  {
    id: "loop",
    label: "Loop",
    group: "Playback",
    keys: "L",
    icon: Repeat,
    run: ({ session: { player } }) => player.setLoop(!player.getState().loop),
  },
  {
    id: "split",
    label: "Split at playhead",
    group: "Edit",
    keys: "S",
    icon: SquareSplitHorizontal,
    when: (c) => under(c).length > 0,
    run: split,
  },
  {
    id: "trim-start",
    label: "Trim start to playhead",
    group: "Edit",
    keys: "Q",
    icon: ArrowLeftToLine,
    when: (c) => under(c).length > 0,
    run: (c) => trimTo(c, "start"),
  },
  {
    id: "trim-end",
    label: "Trim end to playhead",
    group: "Edit",
    keys: "W",
    icon: ArrowRightToLine,
    when: (c) => under(c).length > 0,
    run: (c) => trimTo(c, "end"),
  },
  {
    id: "undo",
    label: "Undo",
    group: "Edit",
    keys: "Mod Z",
    icon: Undo2,
    run: (c) => void c.session.tl.history.undo(),
  },
  {
    id: "redo",
    label: "Redo",
    group: "Edit",
    keys: "Mod Shift Z",
    icon: Redo2,
    run: (c) => void c.session.tl.history.redo(),
  },
  {
    id: "cut",
    label: "Cut",
    group: "Edit",
    keys: "Mod X",
    icon: Scissors,
    when: some,
    run: (c) => {
      copy(c);
      remove(c);
    },
  },
  {
    id: "copy",
    label: "Copy",
    group: "Edit",
    keys: "Mod C",
    icon: Copy,
    when: some,
    run: copy,
  },
  {
    id: "duplicate",
    label: "Duplicate",
    group: "Edit",
    keys: "Mod D",
    icon: CopyPlus,
    when: some,
    run: (c) =>
      reveal(
        c.session,
        Object.values(
          c.session.apply(
            "Duplicate",
            chosen(c).map((x, i) => ({ op: "duplicate", id: x.id, as: `tmp_${i}` })),
          ).ids,
        ),
      ),
  },
  {
    id: "select-all",
    label: "Select all",
    group: "Edit",
    keys: "Mod A",
    run: ({ session: { tl } }) => tl.select([...tl.store.allClips()].map((c) => c.id)),
  },
  {
    id: "delete",
    label: "Delete",
    group: "Edit",
    keys: "Del",
    icon: Trash2,
    danger: true,
    when: some,
    run: (c) => remove(c),
  },
  {
    id: "delete-gap",
    label: "Delete and keep the gap",
    group: "Edit",
    keys: "Shift Del",
    danger: true,
    when: (c) => chosen(c).some((x) => x.trackId === mainTrack(c)),
    run: (c) => remove(c, true),
  },
  {
    id: "snap",
    label: "Snapping",
    group: "View",
    keys: "N",
    icon: Magnet,
    run: ({ view }) => view.setSnap(!view.getState().snap),
  },
  {
    id: "zoom-in",
    label: "Zoom in",
    group: "View",
    keys: "Mod =",
    icon: ZoomIn,
    run: (c) => c.view.zoom(1.5),
  },
  {
    id: "zoom-out",
    label: "Zoom out",
    group: "View",
    keys: "Mod -",
    icon: ZoomOut,
    run: (c) => c.view.zoom(1 / 1.5),
  },
  {
    id: "zoom-fit",
    label: "Fit the whole edit",
    group: "View",
    keys: "Shift 1",
    icon: Maximize,
    run: (c) => c.view.fit(c.session.tl.store.end),
  },
  {
    id: "export",
    label: "Export…",
    group: "File",
    keys: "Mod Shift E",
    icon: Download,
    when: (c) => c.session.tl.store.end > 0,
    run: (c) => c.openExport(),
  },
];
export const command = (id: string) => COMMANDS.find((c) => c.id === id)!;
