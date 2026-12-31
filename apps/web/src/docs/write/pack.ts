import { REF, ref } from "@arture/ai-client/write";
import type { JSONContent } from "@tiptap/core";
import { fromMarkdown, toMarkdown } from "../convert/markdown";

// what stands for something that is not sent, while the text around it is read and written
const SIGN = /\uE010(\d+)\uE011/;
const VISUAL = new Set(["picture", "design"]);

// what is sent, and the blocks that wait here for their place in the answer
export type Pack = { text: string; kept: { node: JSONContent; at: number }[] };

const words = (n: JSONContent): string => n.text ?? (n.content ?? []).map(words).join("");
const KEPT_ATTRS = ["level", "language", "checked", "tone", "colspan", "rowspan", "start", "tex"];

// what a trip through markdown must not change
function shape(n: JSONContent): string {
  const attrs = KEPT_ATTRS.map((a) => n.attrs?.[a]).filter((v) => v && v !== 1);
  const text = !n.content?.some((c) => c.content || VISUAL.has(c.type ?? ""));
  const inner = text ? words(n).replace(/\s+/g, " ").trim() : n.content!.map(shape).join();
  return `${n.type}(${attrs}|${inner})`;
}
export const survives = (n: JSONContent) => {
  const back = fromMarkdown(toMarkdown({ type: "doc", content: [n] }));
  return back.length === 1 && shape(back[0]!) === shape(n);
};

const nameOf = (n: JSONContent) =>
  n.type === "design"
    ? `design ${n.attrs?.title}`
    : n.type === "picture"
      ? words(n) || n.attrs?.alt || "picture"
      : `${n.type === "table" ? "table" : "block"} that stays as it is`;

const empty = (n: JSONContent) => n.type === "paragraph" && !n.content?.length;

export function pack(blocks: JSONContent[]): Pack {
  const kept: Pack["kept"] = [];
  const names: string[] = [];
  const keep = (node: JSONContent, at: number): JSONContent => {
    kept.push({ node, at });
    names.push(nameOf(node));
    return { type: "paragraph", content: [{ type: "text", text: `\uE010${kept.length}\uE011` }] };
  };
  const swap = (n: JSONContent, at: number): JSONContent =>
    VISUAL.has(n.type ?? "")
      ? keep(n, at)
      : n.content
        ? { ...n, content: n.content.map((c) => swap(c, at)) }
        : n;
  const out = blocks
    .filter((n) => !empty(n))
    .map((n, i) => {
      if (n.type === "horizontalRule") return n;
      const had = kept.length;
      const swapped = swap(n, i);
      if (survives(swapped)) return swapped;
      kept.length = had;
      names.length = had;
      return keep(n, i);
    });
  const text = toMarkdown({ type: "doc", content: out })
    // a gap in brackets is read as it is written
    .replace(/(?<!\[)\\\[([^\][\\]{2,})\\\](?![(\]])/g, "[$1]")
    .replace(new RegExp(SIGN, "g"), (_, n) => ref(+n, names[+n - 1]!))
    .trim();
  return { text, kept };
}

const INLINE = new Set(["text", "hardBreak", "pageLink", "formula"]);

// puts what was kept back at its signs. a sign in the middle of a line splits the line
function settle(nodes: JSONContent[], take: (n: number) => JSONContent | null): JSONContent[] {
  return nodes.flatMap((n) => {
    if (!n.content) return [n];
    if (!n.content.every((c) => INLINE.has(c.type ?? ""))) {
      const content = settle(n.content, take);
      // an item opens with a line of its own
      if (/Item$/.test(n.type ?? "") && content[0]?.type !== "paragraph")
        content.unshift({ type: "paragraph" });
      return [{ ...n, content }];
    }
    const parts: JSONContent[] = [{ ...n, content: [] }];
    for (const c of n.content) {
      let rest = c.text ?? "";
      for (let m = SIGN.exec(rest); m; m = SIGN.exec(rest)) {
        const before = rest.slice(0, m.index).trimEnd();
        if (before) parts.at(-1)!.content!.push({ ...c, text: before });
        const node = take(+m[1]!);
        parts.push(...(node ? [node] : []), { ...n, content: [] });
        rest = rest.slice(m.index + m[0].length).trimStart();
      }
      if (c.type !== "text") parts.at(-1)!.content!.push(c);
      else if (rest) parts.at(-1)!.content!.push({ ...c, text: rest });
    }
    // a line that held only a sign is gone with it
    return parts.length > 1 ? parts.filter((p) => p.type !== n.type || p.content?.length) : parts;
  });
}

// lines that stayed as many keep the side they stood on
function sides(old: JSONContent[], next: JSONContent[]) {
  if (old.length !== next.length) return;
  old.forEach((o, i) => {
    const n = next[i]!;
    if (o.attrs?.align && n.type === o.type) n.attrs = { ...n.attrs, align: o.attrs.align };
  });
}

// a table that kept its columns keeps their widths
function widths(old: JSONContent[], next: JSONContent[]) {
  const tables = (all: JSONContent[]) => all.filter((n) => n.type === "table");
  const were = tables(old);
  tables(next).forEach((t, i) => {
    const first = were[i]?.content?.[0]?.content;
    if (!first || first.length !== t.content?.[0]?.content?.length) return;
    for (const row of t.content)
      row.content?.forEach((cell, c) => {
        const colwidth = first[c]?.attrs?.colwidth;
        if (colwidth) cell.attrs = { ...cell.attrs, colwidth };
      });
  });
}

export type Read = { ok: true; blocks: JSONContent[] } | { ok: false; error: string };

export function unpack(answer: string, { kept }: Pack, old: JSONContent[], whole = true): Read {
  let strange = false;
  const used = new Set<number>();
  // some models wrap a whole page in a code fence
  const bare = /^```(?:markdown|md)\n([\s\S]*?)\n?```$/.exec(answer.trim())?.[1] ?? answer;
  const signed = bare.replace(REF, (_, n) => {
    if (!kept[+n - 1]) strange = true;
    return `\uE010${n}\uE011`;
  });
  if (strange)
    return { ok: false, error: "Arture answered with a picture that is not in this text." };
  const blocks = settle(fromMarkdown(signed), (n) => {
    if (used.has(n)) return null;
    used.add(n);
    return kept[n - 1]!.node;
  });
  // what the answer left out stays where it was
  if (whole)
    kept.forEach(({ node, at }, i) => {
      if (!used.has(i + 1)) blocks.splice(Math.min(at, blocks.length), 0, node);
    });
  widths(old, blocks);
  sides(old, blocks);
  return { ok: true, blocks };
}
