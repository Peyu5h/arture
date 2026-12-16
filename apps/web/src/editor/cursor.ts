import type { Node } from "@arture/schema";
import type { Handle } from "./geometry";
import type { Tool } from "./viewport-types";

const RESIZE: Record<Handle, string> = {
  nw: "nwse-resize",
  se: "nwse-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
};

// what the pointer promises before you press: draw, pan, resize a corner, edit text or move
export function cursorFor(
  tool: Tool,
  o: { space?: boolean; handle?: Handle | null; node?: Node | null; selected?: boolean } = {},
) {
  if (tool === "hand" || o.space) return "grab";
  if (tool !== "select") return "crosshair";
  if (o.handle) return RESIZE[o.handle];
  if (!o.node || o.node.locked) return "default";
  if (o.node.type === "text" && o.selected) return "text";
  return "move";
}
