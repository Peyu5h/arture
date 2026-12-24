import type { Engine } from "@arture/engine";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  ArrowDownToLine,
  ArrowUpToLine,
  BringToFront,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Download,
  Eye,
  FilePlus2,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  LayoutTemplate,
  Lock,
  type LucideIcon,
  Maximize,
  PenLine,
  Play,
  Redo2,
  RefreshCw,
  Scissors,
  SendToBack,
  SquareDashedMousePointer,
  Trash2,
  Undo2,
  Ungroup,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { canFlip, duplicate, flip, remove, reorder } from "./actions";
import { type Align, align, canGroup, canUngroup, distribute, group, ungroup } from "./arrange";
import type { SlideWish } from "./ask/deck/slide-request";
import { slideWork } from "./ask/deck/slide-work";
import { canPaste, copy, paste, roots } from "./clipboard";
import { showing } from "./present/request";
import type { Viewport } from "./viewport";

export interface Ctx {
  vp: Viewport;
  engine: Engine;
  pageId: string;
  openExport: () => void;
}
export interface Command {
  id: string;
  label: string;
  group: "Edit" | "Arrange" | "Align" | "View" | "Page";
  keys?: string;
  icon?: LucideIcon;
  danger?: boolean;
  when?: (c: Ctx) => boolean;
  run: (c: Ctx) => void;
}

const some = (c: Ctx) => c.engine.selected.length > 0;
const many = (n: number) => (c: Ctx) => c.engine.selected.length >= n;
// for a slide of a deck arture made; the panel does the rest
const slide = (what: SlideWish["what"], label: string, icon: LucideIcon): Command => ({
  id: `slide-${what}`,
  label,
  group: "Page",
  icon,
  when: ({ engine, pageId }) => !!engine.store.pages().find((p) => p.id === pageId)?.brief,
  run: (c) => slideWork.ask({ page: c.pageId, what }),
});
const toggle = (c: Ctx, key: "locked" | "visible", label: string) => {
  const ids = roots(c.engine);
  const on = ids.every((id) => c.engine.store.get(id)?.[key]);
  c.vp.apply(
    label,
    ids.map((id) => ({ op: "update", id, props: { [key]: !on } })),
  );
};
const flipCmd = (axis: "x" | "y", label: string, keys: string, icon: LucideIcon): Command => ({
  id: `flip-${axis}`,
  label,
  group: "Arrange",
  keys,
  icon,
  when: (c) => c.engine.selected.some((id) => canFlip(c.engine.store.get(id))),
  run: (c) => flip(c.vp, c.engine, axis),
});
const alignCmd = (how: Align, label: string, keys: string, icon: LucideIcon): Command => ({
  id: `align-${how}`,
  label,
  group: "Align",
  keys,
  icon,
  when: some,
  run: (c) => align(c.vp, c.engine, c.pageId, how),
});

export const COMMANDS: Command[] = [
  {
    id: "undo",
    label: "Undo",
    group: "Edit",
    keys: "Mod Z",
    icon: Undo2,
    run: (c) => c.engine.history.undo(),
  },
  {
    id: "redo",
    label: "Redo",
    group: "Edit",
    keys: "Mod Shift Z",
    icon: Redo2,
    run: (c) => c.engine.history.redo(),
  },
  {
    id: "cut",
    label: "Cut",
    group: "Edit",
    keys: "Mod X",
    icon: Scissors,
    when: some,
    run: (c) => {
      copy(c.engine, c.pageId);
      remove(c.vp, c.engine);
    },
  },
  {
    id: "copy",
    label: "Copy",
    group: "Edit",
    keys: "Mod C",
    icon: Copy,
    when: some,
    run: (c) => void copy(c.engine, c.pageId),
  },
  {
    id: "paste",
    label: "Paste",
    group: "Edit",
    keys: "Mod V",
    icon: ClipboardPaste,
    when: canPaste,
    run: (c) => paste(c.vp, c.engine, c.pageId),
  },
  {
    id: "duplicate",
    label: "Duplicate",
    group: "Edit",
    keys: "Mod D",
    icon: CopyPlus,
    when: some,
    run: (c) => duplicate(c.vp, c.engine),
  },
  {
    id: "select-all",
    label: "Select all",
    group: "Edit",
    keys: "Mod A",
    icon: SquareDashedMousePointer,
    run: (c) => c.engine.select(c.engine.store.childIds(c.pageId)),
  },
  {
    id: "lock",
    label: "Lock or unlock",
    group: "Edit",
    keys: "Mod Shift L",
    icon: Lock,
    when: some,
    run: (c) => toggle(c, "locked", "Lock"),
  },
  {
    id: "hide",
    label: "Show or hide",
    group: "Edit",
    keys: "Mod Shift H",
    icon: Eye,
    when: some,
    run: (c) => toggle(c, "visible", "Hide"),
  },
  {
    id: "delete",
    label: "Delete",
    group: "Edit",
    keys: "Del",
    icon: Trash2,
    danger: true,
    when: some,
    run: (c) => remove(c.vp, c.engine),
  },

  {
    id: "group",
    label: "Group",
    group: "Arrange",
    keys: "Mod G",
    icon: Group,
    when: (c) => canGroup(c.engine),
    run: (c) => group(c.vp, c.engine),
  },
  {
    id: "ungroup",
    label: "Ungroup",
    group: "Arrange",
    keys: "Mod Shift G",
    icon: Ungroup,
    when: (c) => canUngroup(c.engine),
    run: (c) => ungroup(c.vp, c.engine),
  },
  {
    id: "front",
    label: "Bring to front",
    group: "Arrange",
    keys: "Mod Shift ]",
    icon: BringToFront,
    when: some,
    run: (c) => reorder(c.vp, c.engine, "front"),
  },
  {
    id: "forward",
    label: "Bring forward",
    group: "Arrange",
    keys: "Mod ]",
    icon: ArrowUpToLine,
    when: some,
    run: (c) => reorder(c.vp, c.engine, "forward"),
  },
  {
    id: "backward",
    label: "Send backward",
    group: "Arrange",
    keys: "Mod [",
    icon: ArrowDownToLine,
    when: some,
    run: (c) => reorder(c.vp, c.engine, "backward"),
  },
  {
    id: "back",
    label: "Send to back",
    group: "Arrange",
    keys: "Mod Shift [",
    icon: SendToBack,
    when: some,
    run: (c) => reorder(c.vp, c.engine, "back"),
  },
  flipCmd("x", "Flip horizontal", "Shift H", FlipHorizontal2),
  flipCmd("y", "Flip vertical", "Shift V", FlipVertical2),

  alignCmd("left", "Align left", "Alt A", AlignStartVertical),
  alignCmd("center", "Align centre", "Alt H", AlignCenterVertical),
  alignCmd("right", "Align right", "Alt D", AlignEndVertical),
  alignCmd("top", "Align top", "Alt W", AlignStartHorizontal),
  alignCmd("middle", "Align middle", "Alt V", AlignCenterHorizontal),
  alignCmd("bottom", "Align bottom", "Alt S", AlignEndHorizontal),
  {
    id: "distribute-x",
    label: "Distribute horizontally",
    group: "Align",
    keys: "Alt Shift H",
    icon: AlignHorizontalSpaceAround,
    when: many(3),
    run: (c) => distribute(c.vp, c.engine, "x"),
  },
  {
    id: "distribute-y",
    label: "Distribute vertically",
    group: "Align",
    keys: "Alt Shift V",
    icon: AlignVerticalSpaceAround,
    when: many(3),
    run: (c) => distribute(c.vp, c.engine, "y"),
  },

  {
    id: "zoom-in",
    label: "Zoom in",
    group: "View",
    keys: "Mod =",
    icon: ZoomIn,
    run: (c) => c.vp.zoomTo(c.vp.getState().zoom * 1.25),
  },
  {
    id: "zoom-out",
    label: "Zoom out",
    group: "View",
    keys: "Mod -",
    icon: ZoomOut,
    run: (c) => c.vp.zoomTo(c.vp.getState().zoom / 1.25),
  },
  {
    id: "zoom-fit",
    label: "Zoom to fit",
    group: "View",
    keys: "Shift 1",
    icon: Maximize,
    run: (c) => c.vp.fit(),
  },
  {
    id: "zoom-100",
    label: "Zoom to 100%",
    group: "View",
    keys: "Mod 0",
    run: (c) => c.vp.zoomTo(1),
  },

  {
    id: "page-add",
    label: "Add page",
    group: "Page",
    icon: FilePlus2,
    run: (c) => {
      const p = c.engine.store.get(c.pageId);
      if (p) c.vp.setPage(c.engine.addPage(p.w, p.h, "#ffffff", p.id));
    },
  },
  {
    id: "page-duplicate",
    label: "Duplicate page",
    group: "Page",
    icon: CopyPlus,
    run: (c) => {
      const id = c.engine.duplicatePage(c.pageId);
      if (id) c.vp.setPage(id);
    },
  },
  {
    id: "page-delete",
    label: "Delete page",
    group: "Page",
    icon: Trash2,
    danger: true,
    when: (c) => c.engine.store.pages().length > 1,
    run: (c) => {
      c.engine.removePage(c.pageId);
    },
  },
  slide("redo", "Redo slide", RefreshCw),
  slide("layout", "Another layout", LayoutTemplate),
  slide("rewrite", "Rewrite slide…", PenLine),
  {
    id: "present",
    label: "Present",
    group: "Page",
    keys: "Mod Enter",
    icon: Play,
    when: (c) => !c.vp.stacked,
    run: (c) => showing.start(c.pageId),
  },
  {
    id: "present-start",
    label: "Present from the beginning",
    group: "Page",
    keys: "Mod Shift Enter",
    icon: Play,
    when: (c) => !c.vp.stacked,
    run: (c) => showing.start(c.engine.store.pages()[0]!.id),
  },
  {
    id: "export",
    label: "Export…",
    group: "Page",
    keys: "Mod Shift E",
    icon: Download,
    run: (c) => c.openExport(),
  },
];

export const command = (id: string) => COMMANDS.find((c) => c.id === id)!;

const CODE: Record<string, string> = {
  "[": "BracketLeft",
  "]": "BracketRight",
  "=": "Equal",
  "-": "Minus",
  Enter: "Enter",
};

// matches by physical key so alt and shift combinations work on every layout
export function matches(e: KeyboardEvent, keys: string) {
  const parts = keys.split(" ");
  const key = parts[parts.length - 1]!;
  const mod = parts.includes("Mod");
  if ((e.metaKey || e.ctrlKey) !== mod) return false;
  if (e.shiftKey !== parts.includes("Shift") || e.altKey !== parts.includes("Alt")) return false;
  if (key === "Del") return e.key === "Delete" || e.key === "Backspace";
  if (/^[A-Z]$/.test(key)) return e.code === `Key${key}`;
  if (/^\d$/.test(key)) return e.code === `Digit${key}`;
  return e.code === CODE[key];
}

export { keyLabel } from "./key-label";
