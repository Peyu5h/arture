import type { Look } from "@arture/ai-client/piece";
import { SHAPES } from "@arture/assets";
import { registerFont } from "@/lib/font-catalogue";

const [W, H] = [100, 130];

// a look as a very small poster, with their own word on it
export function LookPreview({ look, word = look.name }: { look: Look; word?: string | undefined }) {
  const shape = SHAPES.find((s) => s.name === look.shape);
  const [ground, ink, accent] = look.colours;
  const [x, y, w, h] = look.at;
  const size = Math.min(26, 128 / Math.max(3, word.length), look.title * 1.2);
  const line = Math.max(look.title, size * 0.72 + 9);
  registerFont(look.face);
  const [at, anchor] = look.left ? [9, "start" as const] : [W / 2, "middle" as const];
  const rows = [46, 34, 40].map((wide, i) => ({ wide, y: line + 9 + i * 6 }));
  // no room under a title that stands at the foot
  const up = rows.at(-1)!.y > H - 6 ? -(size + 26) : 0;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden className="block w-full">
      <rect width={W} height={H} fill={ground} />
      {shape && (
        <path
          d={shape.d}
          transform={`translate(${x} ${y}) scale(${w / 100} ${h / 100})`}
          fill={shape.stroke ? "none" : accent}
          fillRule={shape.evenodd ? "evenodd" : "nonzero"}
          {...(shape.stroke && { stroke: accent, strokeWidth: 3 })}
        />
      )}
      <text x={at} y={line} textAnchor={anchor} fontSize={size} fontFamily={look.face} fill={ink}>
        {word}
      </text>
      {rows.map((r) => (
        <rect
          key={r.y}
          x={look.left ? at : at - r.wide / 2}
          y={r.y + up}
          width={r.wide}
          height={1.8}
          fill={ink}
          opacity={0.7}
        />
      ))}
    </svg>
  );
}
