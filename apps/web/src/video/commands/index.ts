import { Download, Magnet, Maximize, ZoomIn, ZoomOut } from "lucide-react";
import { EDIT } from "./edit";
import { PICTURE } from "./picture";
import { PLAYBACK } from "./playback";
import type { Command } from "./types";

export type { Command, Ctx } from "./types";

const VIEW: Command[] = [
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
export const COMMANDS: Command[] = [...PLAYBACK, ...EDIT, ...PICTURE, ...VIEW];
export const command = (id: string) => COMMANDS.find((c) => c.id === id)!;
