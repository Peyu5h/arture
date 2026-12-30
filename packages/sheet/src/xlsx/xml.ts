export type Node = { name: string; at: Record<string, string>; kids: Node[]; text: string };

const ENTITY = /&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi;
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
export const decoded = (s: string) =>
  s.includes("&")
    ? s.replace(ENTITY, (_, hex, dec, name) =>
        name ? NAMED[name.toLowerCase()]! : String.fromCodePoint(hex ? parseInt(hex, 16) : +dec),
      )
    : s;
// excel writes what xml cannot hold as _x000D_
export const words = (s: string) =>
  decoded(s)
    .replace(/_x([0-9A-F]{4})_/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\r\n?/g, "\n");

const ATTRIBUTE = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
// names without the prefix a file may have chosen for them
const bare = (s: string) => s.slice(s.indexOf(":") + 1);
export function attributes(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of s.matchAll(ATTRIBUTE)) {
    const name = bare(m[1]!);
    // r:id beside id: the first one written stays
    out[name] ??= decoded(m[2] ?? m[3] ?? "");
  }
  return out;
}

const TAG =
  /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<[?!][^>]*>|<(\/?)([\w:.-]+)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>|([^<]+)/g;
// a small part of a file as a tree; the cells of a sheet are read without one
export function parse(xml: string): Node {
  const root: Node = { name: "", at: {}, kids: [], text: "" };
  const open = [root];
  for (const [, data, close, name, rest, single, text] of xml.matchAll(TAG)) {
    const here = open.at(-1)!;
    if (data !== undefined) here.text += data;
    else if (text !== undefined) here.text += decoded(text);
    else if (!name) continue;
    else if (close) {
      if (open.length > 1) open.pop();
    } else {
      const node: Node = { name: bare(name), at: attributes(rest!), kids: [], text: "" };
      here.kids.push(node);
      if (!single) open.push(node);
    }
  }
  return root;
}

export const kid = (n: Node | undefined, name: string) => n?.kids.find((k) => k.name === name);
export const kids = (n: Node | undefined, name: string) =>
  n?.kids.filter((k) => k.name === name) ?? [];
export const down = (n: Node | undefined, ...path: string[]) => path.reduce(kid, n);
export function* all(n: Node, name: string): Iterable<Node> {
  for (const k of n.kids) {
    if (k.name === name) yield k;
    yield* all(k, name);
  }
}
// written without a value it means yes
export const on = (n: Node | undefined) => !!n && !/^(0|false|none)$/.test(n.at.val ?? "1");

// biome-ignore lint/suspicious/noControlCharactersInRegex: these cannot stand in xml at all
const NEVER = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g;
export const encoded = (s: string) =>
  s.replace(NEVER, "").replace(/[&<>"]/g, (c) => {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!;
  });
export const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
