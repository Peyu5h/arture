import { DESIGN, DESIGNS, KINDS } from "@arture/resume";
import {
  Download,
  FileUp,
  LayoutTemplate,
  Minus,
  Plus,
  Redo2,
  SquareMinus,
  Undo2,
} from "lucide-react";
import type { Command } from "@/lib/command";
import { zoomBy } from "./page/zoom";
import type { Format } from "./save";
import { save } from "./save-menu";
import type { ResumeSession } from "./session";

export const GROUPS = ["Resume", "Design", "Parts", "View"] as const;
type Cmd = Command<ResumeSession, (typeof GROUPS)[number]>;

const EXPORTS: [Format, string][] = [
  ["pdf", "Export as PDF"],
  ["word", "Export as Word"],
  ["text", "Export as plain text"],
  ["json", "Export as JSON Resume"],
];

export const COMMANDS: readonly Cmd[] = [
  {
    id: "undo",
    label: "Undo",
    group: "Resume",
    keys: "Mod Z",
    icon: Undo2,
    when: (s) => s.canUndo(),
    run: (s) => s.undo(),
  },
  {
    id: "redo",
    label: "Redo",
    group: "Resume",
    keys: "Mod Shift Z",
    icon: Redo2,
    when: (s) => s.canRedo(),
    run: (s) => s.redo(),
  },
  {
    id: "templates",
    label: "Templates",
    group: "Resume",
    icon: LayoutTemplate,
    asks: true,
    run: (s) => s.set("library", true),
  },
  {
    id: "import",
    label: "Read a resume from a file",
    group: "Resume",
    icon: FileUp,
    asks: true,
    run: (s) => s.set("picking", true),
  },
  ...EXPORTS.map(
    ([format, label]): Cmd => ({
      id: `export-${format}`,
      label,
      group: "Resume",
      icon: Download,
      asks: true,
      when: (s) => !s.cv.empty,
      run: (s) => save(s, format),
    }),
  ),
  ...DESIGNS.map(
    (design): Cmd => ({
      id: `design-${design}`,
      label: `Design: ${DESIGN[design].name}`,
      group: "Design",
      run: (s) => s.cv.setLook({ design, color: null }),
    }),
  ),
  {
    id: "one-page",
    label: "Fill one page",
    group: "Design",
    icon: SquareMinus,
    name: (s) => (s.cv.value.look.onePage ? "Leave the pages as they come" : "Fill one page"),
    run: (s) => s.cv.setLook({ onePage: !s.cv.value.look.onePage }),
  },
  ...Object.entries(KINDS).map(
    ([kind, { title }]): Cmd => ({
      id: `add-${kind}`,
      label: kind === "custom" ? "Add a part of your own" : `Add ${title.toLowerCase()}`,
      group: "Parts",
      icon: Plus,
      when: (s) => kind === "custom" || !s.cv.value.sections.some((x) => x.kind === kind),
      run: (s) => s.go({ section: s.cv.addSection(kind) }),
    }),
  ),
  { id: "larger", label: "Larger", group: "View", icon: Plus, run: (s) => zoomBy(s, 1) },
  { id: "smaller", label: "Smaller", group: "View", icon: Minus, run: (s) => zoomBy(s, -1) },
];
