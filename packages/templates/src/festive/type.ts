import type { card } from "./card";

type Card = ReturnType<typeof card>;
type Write = Parameters<Card["write"]>;

// letters with a side to them: the same words laid one behind another, kept as one group
export function deep(
  c: Card,
  [name, text, font, size, [x, y, width], color, more]: Write,
  {
    side,
    by = 14,
    steps = 7,
    lean = 0.7,
  }: { side: string; by?: number; steps?: number; lean?: number },
) {
  c.group(name, () => {
    for (let i = steps; i > 0; i--) {
      const far = (i / steps) * by;
      c.write("Side", text, font, size, [x + far * lean, y + far, width], side, more);
    }
    c.write("Face", text, font, size, [x, y, width], color, more);
  });
}
