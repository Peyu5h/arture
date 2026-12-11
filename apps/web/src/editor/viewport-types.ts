import type { Box, Handle } from "./geometry";

export type Tool = "select" | "frame" | "rect" | "ellipse" | "text" | "hand";
export type Drag =
  | { kind: "pan"; sx: number; sy: number; vx: number; vy: number }
  | { kind: "move"; sx: number; sy: number; start: Map<string, Box>; moved: boolean }
  | { kind: "resize"; id: string; handle: Handle; sx: number; sy: number; start: Box }
  | { kind: "create"; tool: Tool; sx: number; sy: number; box: Box };

export interface UiState {
  tool: Tool;
  zoom: number;
  selection: readonly string[];
  version: number;
  page: string;
  editing: string | null;
}
