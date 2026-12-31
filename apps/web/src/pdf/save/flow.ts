import type { Words } from "@arture/pdf/write";
import type { JSONContent } from "@tiptap/core";

type Line = { text: string; x: number; y: number; end: number; size: number };
export type Part = { kind: "text" | "bullet" | "number"; level: number; text: string };

const straight = (w: Words) => Math.abs(w.angle) < 2;

// words of a page one after another, as the lines they stand on
export function rows(words: readonly Words[]) {
  const lines: Line[] = [];
  for (const { text, x, y, w, size } of words.filter(straight)) {
    const last = lines.at(-1);
    const gap = last ? x - last.end : 0;
    const near = last && Math.abs(y - last.y) < size * 0.45 && gap > -size && gap < size * 1.6;
    if (near) {
      last.text += ` ${text.trim()}`;
      last.end = x + w;
      last.size = Math.max(last.size, size);
    } else if (text.trim()) lines.push({ text: text.trim(), x, y, end: x + w, size });
  }
  return lines;
}

// a line that was laid over the page, before the first one that stands under it
export function among(lines: readonly Line[], line: Line) {
  const at = lines.findIndex((l) => l.y > line.y && l.x < line.end && l.end > line.x);
  return at < 0 ? [...lines, line] : lines.toSpliced(at, 0, line);
}

const MARK = /^([•●▪◦‣·–—-]|\d{1,3}[.)])\s+(?=\S)/;
const half = (size: number) => Math.round(size * 2) / 2;
// a heading is larger than what most is written in, and no longer than this
const LARGER = 1.1;
const LONGEST = 90;

// the size most letters have, and the sizes of headings, the largest first
function sizes(pages: readonly (readonly Line[])[]) {
  const all = pages.flat();
  const letters = new Map<number, number>();
  for (const { size, text } of all)
    letters.set(half(size), (letters.get(half(size)) ?? 0) + text.length);
  const [body = 0] = [...letters].sort((a, b) => b[1] - a[1])[0] ?? [];
  const larger = all.filter((l) => half(l.size) >= body * LARGER && l.text.length <= LONGEST);
  const heads = [...new Set(larger.map((l) => half(l.size)))].sort((a, b) => b - a);
  return { body, heads };
}

// lines put back together into headings, paragraphs and items
export function flow(pages: readonly (readonly Line[])[]): Part[] {
  const { body, heads } = sizes(pages);
  const levelOf = (l: Line) =>
    half(l.size) >= body * LARGER && l.text.length <= LONGEST ? heads.indexOf(half(l.size)) + 1 : 0;
  return pages.flatMap((lines) => {
    const right = Math.max(0, ...lines.map((l) => l.end));
    const parts: Part[] = [];
    let last: Line | undefined;
    for (const line of lines) {
      const level = levelOf(line);
      const mark = level ? null : line.text.match(MARK);
      const part = parts.at(-1);
      const down = last ? line.y - last.y : 0;
      const goesOn =
        last &&
        part?.level === level &&
        !mark &&
        half(last.size) === half(line.size) &&
        down > 0 &&
        down < line.size * 1.9 &&
        // a line that stops early at the end of a sentence ends its paragraph
        (level > 0 || last.end > right * 0.8 || !/[.:;!?]$/.test(last.text));
      if (goesOn) part.text = joined(part.text, line.text);
      else
        parts.push({
          kind: mark ? (/\d/.test(mark[1]!) ? "number" : "bullet") : "text",
          level: Math.min(3, level),
          text: mark ? line.text.slice(mark[0].length) : line.text,
        });
      last = line;
    }
    return parts;
  });
}

// a word that was parted at the end of a line is whole again
const joined = (a: string, b: string) =>
  /\p{Ll}-$/u.test(a) && /^\p{Ll}/u.test(b) ? a.slice(0, -1) + b : `${a} ${b}`;

const LISTS = { bullet: "bulletList", number: "orderedList" } as const;
const words = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });

export function toBlocks(parts: readonly Part[]): JSONContent {
  const content: JSONContent[] = [];
  for (const { kind, level, text } of parts) {
    if (kind === "text") {
      content.push(level ? { ...words(text), type: "heading", attrs: { level } } : words(text));
      continue;
    }
    const type = LISTS[kind];
    const item = { type: "listItem", content: [words(text)] };
    const list = content.at(-1);
    if (list?.type === type) list.content?.push(item);
    else content.push({ type, content: [item] });
  }
  return { type: "doc", content };
}

export const toText = (parts: readonly Part[]) =>
  parts
    .map(({ kind, text }, i) => {
      const line = kind === "text" ? text : `- ${text}`;
      return i && (kind === "text" || parts[i - 1]!.kind === "text") ? `\n${line}` : line;
    })
    .join("\n");
