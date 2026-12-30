import type { Layer } from "@arture/ai-client/chart";

type Props = {
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
  opacity?: number;
  radius?: number | number[];
  d?: string;
  viewBox?: [number, number];
  stroke?: { color: string; width: number };
  size?: number;
  weight?: number;
  color?: string;
  align?: string;
};

// a bar with corners of their own
function rounded({ x, y, w, h }: Props, [a, b, c, d]: number[]) {
  return `M${x + a!} ${y}H${x + w - b!}Q${x + w} ${y} ${x + w} ${y + b!}V${y + h - c!}Q${x + w} ${y + h} ${x + w - c!} ${y + h}H${x + d!}Q${x} ${y + h} ${x} ${y + h - d!}V${y + a!}Q${x} ${y} ${x + a!} ${y}Z`;
}

// the shapes a design would get, drawn as a picture
export function Shape({ layer: { type, text, props } }: { layer: Layer }) {
  const p = props as Props;
  const paint = { fill: p.fill, opacity: p.opacity };
  if (type === "rect") {
    if (Array.isArray(p.radius)) return <path d={rounded(p, p.radius)} {...paint} />;
    return <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.radius} {...paint} />;
  }
  if (type === "ellipse")
    return <ellipse cx={p.x + p.w / 2} cy={p.y + p.h / 2} rx={p.w / 2} ry={p.h / 2} {...paint} />;
  if (type === "path") {
    const [vw, vh] = p.viewBox ?? [p.w, p.h];
    const scale = `translate(${p.x} ${p.y}) scale(${p.w / vw} ${p.h / vh})`;
    return (
      <path
        d={p.d}
        transform={scale}
        {...(p.stroke
          ? {
              fill: "none",
              stroke: p.stroke.color,
              strokeWidth: p.stroke.width,
              opacity: p.opacity,
            }
          : paint)}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    );
  }
  const [x, anchor] =
    p.align === "center"
      ? [p.x + p.w / 2, "middle" as const]
      : p.align === "right"
        ? [p.x + p.w, "end" as const]
        : [p.x, "start" as const];
  const size = p.size ?? 28;
  const line = size * 1.18;
  return (
    <text
      x={x}
      y={p.y + size * 0.93}
      textAnchor={anchor}
      fontSize={size}
      fontWeight={p.weight}
      fill={p.color}
      opacity={p.opacity}
    >
      {lines(text ?? "", p.w, size).map((t, i) => (
        <tspan key={`${i.toString()}${t}`} x={x} dy={i ? line : 0}>
          {t}
        </tspan>
      ))}
    </text>
  );
}
// svg does not wrap words by itself
function lines(text: string, w: number, size: number): string[] {
  const most = Math.max(4, w / (size * 0.54));
  if (text.length <= most) return [text];
  const out = [""];
  for (const word of text.split(" ")) {
    const last = out.at(-1)!;
    if (!last || last.length + word.length < most)
      out[out.length - 1] = last ? `${last} ${word}` : word;
    else out.push(word);
  }
  return out.slice(0, 3);
}
