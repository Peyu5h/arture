import {
  ArrowLeftToLine,
  ArrowRightToLine,
  Blend,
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
import {
  chosen,
  copy,
  cutNear,
  jump,
  mainTrack,
  remove,
  some,
  split,
  transition,
  trimTo,
  under,
} from "./actions";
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
    id: "transition",
    label: "Transition at the nearest cut",
    group: "Edit",
    keys: "T",
    icon: Blend,
    when: (c) => !!cutNear(c),
    run: transition,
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
