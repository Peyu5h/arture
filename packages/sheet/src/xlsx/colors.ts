import type { Node } from "./xml";

const OLD =
  "000000FFFFFFFF000000FF000000FFFFFF00FF00FF00FFFF800000008000000080808000800080008080C0C0C08080809999FF993366FFFFCCCCFFFF660066FF80800066CCCCCCFF000080FF00FFFFFF0000FFFF8000808000000080800000FF00CCFFCCFFFFCCFFCCFFFF9999CCFFFF99CCCC99FFFFCC993366FF33CCCC99CC00FFCC00FF9900FF6600666699969696003366339966003300333300993300993366333399333333";
const OFFICE =
  "FFFFFF 000000 E7E6E6 44546A 4472C4 ED7D31 A5A5A5 FFC000 5B9BD5 70AD47 0563C1 954F72";

// the colours a theme stands for, light ones first as cells count them
export function themeOf(root: Node | undefined): string[] {
  const usual = OFFICE.split(" ");
  const scheme = root?.kids[0]?.kids[0]?.kids.find((k) => k.name === "clrScheme");
  if (!scheme) return usual;
  const read = scheme.kids.map((k, i) => {
    const c = k.kids[0];
    return (c?.at.lastClr ?? c?.at.val ?? usual[i] ?? "000000").toUpperCase();
  });
  [read[0], read[1], read[2], read[3]] = [read[1]!, read[0]!, read[3]!, read[2]!];
  return read;
}

// lighter or darker by a part, as excel does it: only the lightness moves
function tinted(hex: string, tint: number): string {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
    number,
    number,
    number,
  ];
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  const l = (most + least) / 2;
  const d = most - least;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = !d
    ? 0
    : most === r
      ? ((g - b) / d + 6) % 6
      : most === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  const next = tint < 0 ? l * (1 + tint) : l + (1 - l) * tint;
  const a = s * Math.min(next, 1 - next);
  const part = (n: number) => {
    const k = (n + h * 2) % 12;
    return Math.round((next - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255);
  };
  return [part(0), part(8), part(4)].map((v) => v.toString(16).padStart(2, "0")).join("");
}

export function colorOf(n: Node | undefined, theme: string[]): string | undefined {
  if (!n) return undefined;
  const { rgb, theme: t, indexed, tint } = n.at;
  const i = Number(indexed);
  const hex =
    rgb?.slice(-6) ??
    (t !== undefined
      ? theme[Number(t)]
      : indexed !== undefined && i < 64
        ? OLD.slice((i < 8 ? i : i - 8) * 6).slice(0, 6)
        : undefined);
  if (!hex || !/^[0-9a-f]{6}$/i.test(hex)) return undefined;
  return `#${(tint ? tinted(hex, Number(tint)) : hex).toLowerCase()}`;
}
