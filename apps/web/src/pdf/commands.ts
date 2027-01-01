import {
  Copy,
  CopyPlus,
  Crop,
  FileOutput,
  FilePlus2,
  Files,
  ImagePlus,
  Maximize,
  MoveHorizontal,
  Printer,
  Redo2,
  RotateCcw,
  RotateCw,
  ScanText,
  Search,
  Signature,
  TextSearch,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { duplicate, remove } from "@/editor/actions";
import type { Command } from "@/lib/command";
import { blankPage } from "./bring";
import { copyPages, removePages, turnPages } from "./pages";
import type { PdfSession } from "./session";
import { ALL_TOOLS } from "./tools";
import { fitWidth } from "./view";

export const GROUPS = ["Edit", "Pages", "Tools", "View"] as const;
type Cmd = Command<PdfSession, (typeof GROUPS)[number]>;

// the pages chosen in the list, or the one on screen
export const pagesOf = (s: PdfSession) => {
  const chosen = s.pages.map((p) => p.id).filter((id) => s.chosen.has(id));
  return chosen.length ? chosen : s.page ? [s.page.id] : [];
};
const some = (s: PdfSession) => s.engine.selected.length > 0;
const several = (one: string, many: string) => (s: PdfSession) =>
  pagesOf(s).length > 1 ? many : one;
const zoom = (by: number) => (s: PdfSession) => s.vp?.zoomTo(s.vp.view.zoom * by);

export const COMMANDS: readonly Cmd[] = [
  {
    id: "undo",
    label: "Undo",
    group: "Edit",
    keys: "Mod Z",
    icon: Undo2,
    when: (s) => s.canUndo(),
    run: (s) => s.undo(),
  },
  {
    id: "redo",
    label: "Redo",
    group: "Edit",
    keys: "Mod Shift Z",
    icon: Redo2,
    when: (s) => s.canRedo(),
    run: (s) => s.redo(),
  },
  {
    id: "duplicate",
    label: "Duplicate",
    group: "Edit",
    keys: "Mod D",
    icon: CopyPlus,
    when: some,
    run: (s) => s.vp && duplicate(s.vp, s.engine),
  },
  {
    id: "delete",
    label: "Delete",
    group: "Edit",
    keys: "Del",
    icon: Trash2,
    danger: true,
    when: some,
    run: (s) => s.vp && remove(s.vp, s.engine),
  },
  {
    id: "find",
    label: "Find in the file",
    group: "Edit",
    keys: "Mod F",
    icon: TextSearch,
    when: (s) => !s.empty,
    asks: true,
    run: (s) => s.set("finding", true),
  },
  {
    id: "search",
    label: "Find an action",
    group: "Edit",
    keys: "Mod K",
    icon: Search,
    asks: true,
    run: (s) => s.set("searching", true),
  },
  {
    id: "print",
    label: "Print",
    group: "Edit",
    keys: "Mod P",
    icon: Printer,
    when: (s) => !s.empty,
    asks: true,
    run: (s) => void s.during("Preparing", async () => (await import("./save/print")).print(s)),
  },
  {
    id: "sign",
    label: "Sign",
    group: "Tools",
    keys: "S",
    icon: Signature,
    when: (s) => !s.empty,
    asks: true,
    run: (s) => s.set("signing", "here"),
  },
  {
    id: "picture",
    label: "Add a picture",
    group: "Tools",
    icon: ImagePlus,
    when: (s) => !s.empty,
    asks: true,
    run: (s) => s.set("picturing", true),
  },
  {
    id: "scan",
    label: "Read scanned pages",
    group: "Tools",
    icon: ScanText,
    when: (s) => !s.empty,
    asks: true,
    run: (s) => s.set("scanning", true),
  },
  {
    id: "turn-right",
    label: "Turn page right",
    group: "Pages",
    keys: "Mod ]",
    icon: RotateCw,
    name: several("Turn page right", "Turn pages right"),
    run: (s) => turnPages(s, pagesOf(s), 90),
  },
  {
    id: "turn-left",
    label: "Turn page left",
    group: "Pages",
    keys: "Mod [",
    icon: RotateCcw,
    name: several("Turn page left", "Turn pages left"),
    run: (s) => turnPages(s, pagesOf(s), -90),
  },
  {
    id: "page-crop",
    label: "Crop page",
    group: "Pages",
    keys: "C",
    icon: Crop,
    name: several("Crop page", "Crop pages"),
    when: (s) => !s.empty,
    asks: true,
    run: (s) => s.set("cropping", pagesOf(s)[0] ?? null),
  },
  {
    id: "page-copy",
    label: "Duplicate page",
    group: "Pages",
    icon: Copy,
    name: several("Duplicate page", "Duplicate pages"),
    run: (s) => copyPages(s, pagesOf(s)),
  },
  {
    id: "page-blank",
    label: "Add a blank page after",
    group: "Pages",
    icon: FilePlus2,
    run: (s) => void blankPage(s, pagesOf(s).at(-1)),
  },
  {
    id: "page-files",
    label: "Add pages from files",
    group: "Pages",
    icon: Files,
    asks: true,
    run: (s) => s.set("picking", pagesOf(s).at(-1) ?? null),
  },
  {
    id: "page-out",
    label: "Save page as its own file",
    group: "Pages",
    icon: FileOutput,
    name: several("Save page as its own file", "Save pages as their own file"),
    asks: true,
    run: (s) => s.set("saving", "chosen"),
  },
  {
    id: "page-delete",
    label: "Delete page",
    group: "Pages",
    icon: Trash2,
    danger: true,
    name: several("Delete page", "Delete pages"),
    when: (s) => pagesOf(s).length < s.pages.length,
    run: (s) => removePages(s, pagesOf(s)),
  },
  ...ALL_TOOLS.map(
    ({ id, label, key, Icon }): Cmd => ({
      id: `tool-${id}`,
      label,
      group: "Tools",
      keys: key,
      icon: Icon,
      asks: true,
      run: (s) => s.use(id),
    }),
  ),
  { id: "zoom-in", label: "Zoom in", group: "View", keys: "Mod =", icon: ZoomIn, run: zoom(1.25) },
  {
    id: "zoom-out",
    label: "Zoom out",
    group: "View",
    keys: "Mod -",
    icon: ZoomOut,
    run: zoom(0.8),
  },
  {
    id: "zoom-width",
    label: "Fit the width",
    group: "View",
    keys: "Mod 0",
    icon: MoveHorizontal,
    run: (s) => s.vp && fitWidth(s.vp),
  },
  {
    id: "zoom-page",
    label: "Fit the page",
    group: "View",
    keys: "Shift 1",
    icon: Maximize,
    run: (s) => s.vp?.fit(),
  },
];
const BY_ID = new Map(COMMANDS.map((c) => [c.id, c]));
export const command = (id: string) => BY_ID.get(id)!;
