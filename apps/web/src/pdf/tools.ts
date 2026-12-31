import {
  ArrowUpRight,
  Circle,
  EyeOff,
  Hand,
  Highlighter,
  type LucideIcon,
  MousePointer2,
  PenLine,
  Slash,
  Square,
  StickyNote,
  Strikethrough,
  TextCursorInput,
  Type,
  Underline,
} from "lucide-react";
import type { Tool } from "@/editor/viewport";

// the tools of this editor; the canvas has the others
export type OwnTool =
  | "words"
  | "line"
  | "arrow"
  | "pen"
  | "highlight"
  | "underline"
  | "strike"
  | "hide"
  | "note";
export type ToolId = OwnTool | Exclude<Tool, "frame">;

type Entry = { id: ToolId; label: string; key: string; Icon: LucideIcon; hint?: string };
// those that belong together share a place in the header
export const PLACES: readonly (readonly Entry[])[] = [
  [
    { id: "select", label: "Select", key: "V", Icon: MousePointer2 },
    { id: "hand", label: "Hand", key: "H", Icon: Hand },
  ],
  [
    {
      id: "words",
      label: "Change text",
      key: "E",
      Icon: TextCursorInput,
      hint: "Click a line of the page to write in it",
    },
  ],
  [{ id: "text", label: "Add text", key: "T", Icon: Type }],
  [
    {
      id: "highlight",
      label: "Highlight text",
      key: "U",
      Icon: Highlighter,
      hint: "Drag over words, or anywhere else to mark by hand",
    },
    {
      id: "underline",
      label: "Underline text",
      key: "N",
      Icon: Underline,
      hint: "Drag over words",
    },
    {
      id: "strike",
      label: "Strike out text",
      key: "K",
      Icon: Strikethrough,
      hint: "Drag over words",
    },
  ],
  [
    {
      id: "note",
      label: "Note",
      key: "M",
      Icon: StickyNote,
      hint: "Click where it should be",
    },
  ],
  [
    { id: "pen", label: "Pen", key: "P", Icon: PenLine },
    { id: "line", label: "Line", key: "L", Icon: Slash },
    { id: "arrow", label: "Arrow", key: "A", Icon: ArrowUpRight },
    { id: "rect", label: "Rectangle", key: "R", Icon: Square },
    { id: "ellipse", label: "Ellipse", key: "O", Icon: Circle },
  ],
  [
    {
      id: "hide",
      label: "Hide for good",
      key: "X",
      Icon: EyeOff,
      hint: "Drag over what nobody should see. It is not in the file you save",
    },
  ],
];
export const ALL_TOOLS = PLACES.flat();

const CANVAS: ReadonlySet<ToolId> = new Set(["select", "hand", "text", "rect", "ellipse"]);
export const isOwn = (tool: ToolId): tool is OwnTool => !CANVAS.has(tool);

export type Ink = { color: string; width: number };
// tools with a colour and a width of their own
export const INKS = {
  pen: { color: "#111111", width: 1.5 },
  line: { color: "#111111", width: 1.5 },
  arrow: { color: "#111111", width: 1.5 },
  highlight: { color: "#ffe45c", width: 0 },
  underline: { color: "#d92d20", width: 1 },
  strike: { color: "#d92d20", width: 1 },
} satisfies Partial<Record<OwnTool, Ink>>;
export type InkTool = keyof typeof INKS;
export const hasInk = (tool: ToolId): tool is InkTool => tool in INKS;
