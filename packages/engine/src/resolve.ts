import type { Node, TextRole, TextRun } from "@arture/schema";
import { pageColour } from "./ground";

export interface StyleContext {
  brand: Record<string, string>;
  headingFont: string;
  bodyFont: string;
  scale: number;
}

export const DEFAULT_STYLE: StyleContext = {
  brand: {
    primary: "#111111",
    secondary: "#f2f2f2",
    accent: "#2f6fed",
    text: "#111111",
    background: "#ffffff",
  },
  headingFont: "Geist",
  bodyFont: "Geist",
  scale: 1,
};

const ROLES: Record<TextRole, { size: number; weight: number; heading: boolean }> = {
  display: { size: 96, weight: 700, heading: true },
  h1: { size: 64, weight: 700, heading: true },
  h2: { size: 44, weight: 600, heading: true },
  h3: { size: 32, weight: 600, heading: true },
  body: { size: 24, weight: 400, heading: false },
  caption: { size: 18, weight: 400, heading: false },
  button: { size: 22, weight: 600, heading: false },
};

export function roleRun(role: TextRole, text: string, color: string, ctx: StyleContext): TextRun {
  const r = ROLES[role];
  return {
    text,
    font: r.heading ? ctx.headingFont : ctx.bodyFont,
    weight: r.weight,
    size: Math.round(r.size * ctx.scale),
    color,
  };
}

function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (l1 + 0.05) / (l2 + 0.05);
}

export function backgroundOf(node: Node | undefined) {
  if (!node) return "#ffffff";
  if (node.type === "page") return pageColour(node);
  if ((node.type === "frame" || node.type === "rect") && node.fills[0]?.t === "solid")
    return node.fills[0].color;
  return undefined;
}

export function resolveColor(ref: string, ctx: StyleContext, background = "#ffffff") {
  if (ref.startsWith("#")) return { ok: true as const, color: ref };
  if (ref === "auto")
    return {
      ok: true as const,
      color:
        contrast("#111111", background) >= contrast("#ffffff", background) ? "#111111" : "#ffffff",
    };
  const token = ref.slice("brand.".length);
  const color = ctx.brand[token];
  return color
    ? { ok: true as const, color }
    : {
        ok: false as const,
        error: `unknown brand token ${ref}; known: ${Object.keys(ctx.brand).join(", ")}`,
      };
}
