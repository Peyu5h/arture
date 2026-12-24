export type SlideWish = {
  // counted from 1; the open one when they did not say
  at: number | undefined;
  what: "redo" | "layout" | "rewrite";
  // what they asked for in their own words
  wish?: string;
};

const SLIDE = String.raw`(?:(?:this|the|my)\s+)?(?:slide|page)(?:\s+(?:number\s+)?(\d{1,2}))?`;
const end = String.raw`\s*(?:please|again)?[.!]*\s*$`;
const start = String.raw`^\s*(?:please\s+|can you\s+|could you\s+)?`;
const re = (s: string) => new RegExp(s, "i");
const LAYOUT = String.raw`(?:(?:a|an|the)\s+)?(?:another|a? ?different|other|new)\s+(?:layout|composition|arrangement)`;
const PLAIN: [SlideWish["what"], RegExp][] = [
  ["redo", re(`${start}(?:redo|remake|regenerate|retry|draw again|start over)\\s+${SLIDE}${end}`)],
  [
    "layout",
    re(
      `${start}(?:(?:give|try|show|use|make)(?:\\s+me)?\\s+)?${LAYOUT}\\s+(?:for|of|on)\\s+${SLIDE}${end}`,
    ),
  ],
  ["layout", re(`${start}(?:give|try)\\s+${SLIDE}\\s+${LAYOUT}${end}`)],
  ["layout", re(`${start}(?:shuffle|change the layout of|lay out)\\s+${SLIDE}${end}`)],
];
const REWRITE = re(`${start}(?:rewrite|reword|rephrase)\\s+${SLIDE}\\s*[:,.]?\\s*(.*)$`);

// "another layout for slide 3" and the like, which go back to whoever drew the slide. everything
// else about a slide is an edit
export function slideRequest(text: string): SlideWish | null {
  for (const [what, r] of PLAIN) {
    const m = text.match(r);
    if (m) return { what, at: m[1] ? Number(m[1]) : undefined };
  }
  const m = text.match(REWRITE);
  if (!m || text.includes("\n")) return null;
  const at = m[1] ? Number(m[1]) : undefined;
  return { what: "rewrite", at, wish: m[2] || "Say it better: shorter, plainer, sharper." };
}
