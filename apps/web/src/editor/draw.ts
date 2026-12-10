import type { Box } from "./geometry";
import type { Tool } from "./viewport";

const FILL = { rect: "#d4d4d8", ellipse: "#a1a1aa", frame: "#ffffff" } as const;

// the create op for a drawn box; a click without a drag gets a default size
export function drawOps(tool: Tool, box: Box, pageId: string) {
  const text = tool === "text";
  const b = box.w < 4 && box.h < 4 ? { ...box, w: text ? 320 : 160, h: text ? 40 : 160 } : box;
  const props: Record<string, unknown> = {
    x: Math.round(b.x),
    y: Math.round(b.y),
    w: Math.round(b.w),
    h: Math.round(b.h),
  };
  if (!text) props.fills = [{ t: "solid", color: FILL[tool as keyof typeof FILL] }];
  if (tool === "frame") props.strokes = [{ paint: { t: "solid", color: "#e4e4e7" }, width: 1 }];
  return [
    {
      op: "create",
      id: "tmp_new",
      type: tool,
      parentId: pageId,
      props,
      ...(text && { text: "Add a heading", textRole: "h3" }),
    },
  ];
}
