import type { NodeOf, TextRun } from "@arture/schema";
import { fitText } from "@/editor/text/fit";

export const LOOK = { lineHeight: 1.2, align: "left", valign: "top", autoSize: "width" } as const;
const SIZE = 100;

// how large one line is for each px of its size
export function lineSize(run: Omit<TextRun, "size">) {
  const node = { ...LOOK, type: "text", runs: [{ ...run, size: SIZE }], x: 0, y: 0, w: 1, h: 1 };
  const { w = 1, h = 1 } = fitText(node as unknown as NodeOf<"text">);
  return { w: w / SIZE, h: h / SIZE };
}
