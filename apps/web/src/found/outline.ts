import { period, shown } from "@arture/resume/model";
import { sampleOf } from "@arture/resume/samples";
import type { Starter } from "@arture/templates/starters";
import type { JSONContent } from "@tiptap/core";
import { PAGES } from "@/docs/starters";
import { STARTS, type StartId } from "@/docs/starts";

export type Part = { title: string; lines: string[] };

const plain = (line: string) =>
  line
    .replace(/<!--.*?-->|<[^>]+>/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:>\s*)?(?:[-*+]|\d+\.|#+)?\s*(?:\[[ x]\]\s*)?/, "")
    .replace(/\*\*|__|`|(?<!\w)[*_]|[*_](?!\w)/g, "")
    .trim();
// rows of a table are read as lines, without its head
const rows = (text: string) =>
  text.replace(/^\|.*\n\|[\s:|-]+\n/gm, "").replace(/^\|(.*)\|$/gm, (_, row: string) =>
    row
      .split(/\s*\|\s*/)
      .filter(Boolean)
      .join(", "),
  );
const isText = (line: string) => !/^\s*(?:>?\s*\[!|:?-{3}|\$\$|```|<!--|$)/.test(line);

function ofText(text: string): Part[] {
  const [top = "", ...parts] = rows(text).split(/^#{2,3} /m);
  return [`At the top\n${top.replace(/^# .*/, "")}`, ...parts].map((part) => {
    const [title = "", ...rest] = part.split("\n");
    return { title: plain(title), lines: rest.filter(isText).map(plain).filter(Boolean) };
  });
}

// the first documents are kept as blocks, the later ones as markdown
function textOf(n: JSONContent): string {
  const inner = (n.content ?? []).map(textOf);
  if (n.type === "text") return n.text ?? "";
  if (n.type === "heading") return `${"#".repeat(n.attrs?.level ?? 2)} ${inner.join("")}\n`;
  if (n.type === "tableRow")
    return `${inner
      .map((c) => c.trim())
      .filter(Boolean)
      .join(", ")}\n`;
  return n.type === "paragraph" ? `${inner.join("")}\n` : inner.join("");
}
const ofDoc = (id: string) => {
  const blocks = Object.hasOwn(STARTS, id) && STARTS[id as StartId].blocks;
  return ofText(blocks ? blocks.map(textOf).join("") : (PAGES[id] ?? ""));
};

function ofResume(id: string): Part[] {
  const resume = sampleOf(id)?.resume;
  return (resume ? shown(resume) : []).map((s) => ({
    title: s.title,
    lines: [
      s.text,
      ...s.groups.map((g) => [g.label, g.items].filter(Boolean).join(": ")),
      ...s.entries.flatMap((e) => [
        [e.title, e.place, period(e)].filter(Boolean).join(", "),
        ...e.points.slice(0, 2),
      ]),
    ].filter(Boolean),
  }));
}

// what is written in a template, part by part, so its page says more than its picture
export function outline({ kind, id }: Starter): Part[] {
  const parts = kind === "resume" ? ofResume(id) : ofDoc(id);
  // a letter is one part, and all of it is worth reading
  const most = parts.length < 3 ? 12 : 4;
  return parts.map((p) => ({ ...p, lines: p.lines.slice(0, most) })).filter((p) => p.lines.length);
}
