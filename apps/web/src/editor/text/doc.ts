import { normalizeRuns } from "@arture/engine";
import type { TextRun } from "@arture/schema";
import type { JSONContent } from "@tiptap/core";

// every character carries one mark with its whole run style, so the way back is exact
export const MARK = "textStyle";
export type RunAttrs = Omit<TextRun, "text">;

export const attrsOf = ({ text: _, ...r }: TextRun): RunAttrs => ({
  ...r,
  italic: !!r.italic,
  underline: !!r.underline,
  spacing: r.spacing ?? 0,
});

function fromAttrs(a: Record<string, unknown>, base: TextRun): TextRun {
  const spacing = Number(a.spacing ?? 0);
  return {
    text: "",
    font: String(a.font ?? base.font),
    weight: Number(a.weight ?? base.weight),
    size: Number(a.size ?? base.size),
    color: String(a.color ?? base.color),
    ...(a.italic ? { italic: true } : {}),
    ...(a.underline ? { underline: true } : {}),
    ...(spacing ? { spacing } : {}),
  };
}

export function runsToDoc(runs: readonly TextRun[]): JSONContent {
  const paras: JSONContent[][] = [[]];
  for (const r of runs)
    r.text.split("\n").forEach((part, i) => {
      if (i > 0) paras.push([]);
      if (part)
        paras[paras.length - 1]!.push({
          type: "text",
          text: part,
          marks: [{ type: MARK, attrs: attrsOf(r) }],
        });
    });
  return {
    type: "doc",
    content: paras.map((content) =>
      content.length ? { type: "paragraph", content } : { type: "paragraph" },
    ),
  };
}

// text without a mark (pasted, or typed at an empty line) takes the style before it
export function docToRuns(doc: JSONContent, fallback: TextRun): TextRun[] {
  const out: TextRun[] = [];
  let last = { ...fallback, text: "" };
  (doc.content ?? []).forEach((p, i) => {
    if (i > 0) out.push({ ...last, text: "\n" });
    for (const t of p.content ?? []) {
      if (t.type !== "text" || !t.text) continue;
      const attrs = t.marks?.find((m) => m.type === MARK)?.attrs;
      if (attrs) last = fromAttrs(attrs, last);
      out.push({ ...last, text: t.text });
    }
  });
  return normalizeRuns(out.length ? out : [last]);
}

// words typed at the end take the style there
export function append(runs: readonly TextRun[], typed: string): TextRun[] {
  const last = runs.at(-1)!;
  return normalizeRuns([...runs.slice(0, -1), { ...last, text: last.text + typed }]);
}

export const plain = (runs: readonly TextRun[]) => runs.map((r) => r.text).join("");
