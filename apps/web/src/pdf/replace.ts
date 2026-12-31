import type { Line } from "@arture/pdf";
import type { NodeOf } from "@arture/schema";
import { fitText } from "@/editor/text/fit";
import { sayCannot } from "./change";
import type { Hit } from "./find";
import { placesOf, respell } from "./respell";
import { type Rewrite, rewritten } from "./rewrite";
import type { PageNode, PdfSession } from "./session";

type Text = NodeOf<"text">;
export const textOf = (n: Text) => n.runs.map((r) => r.text).join("");

const isAt = (hit: Hit, line: Line, from: number) =>
  "reach" in hit && hit.reach.line.strings[0]?.n === line.strings[0]?.n && hit.reach.from === from;

// the ops that write other words in place of some on a page and on the layers over it, and in how
// many places. null when the page cannot be changed
export async function replaceOn(
  s: PdfSession,
  page: PageNode,
  wanted: string,
  words: string,
  only?: Hit,
) {
  const { store } = s.engine;
  const read = page.source && (await s.words.page(page.source).catch(() => null));
  let count = 0;
  const lines: Rewrite[] = (read?.seen ?? []).flatMap((line) => {
    const all = placesOf(line.text, wanted);
    const spots = only ? all.filter((p) => isAt(only, line, p.from)) : all;
    count += spots.length;
    return spots.length ? [{ line, say: (runs) => respell(runs, spots, words) }] : [];
  });
  const layers = store.descendants(page.id).flatMap((id) => {
    const n = store.get(id);
    if (n?.type !== "text" || (only && !("layer" in only && only.layer === id))) return [];
    const all = placesOf(textOf(n), wanted);
    const spots = only ? all.slice(0, 1) : all;
    if (!spots.length) return [];
    count += spots.length;
    const runs = respell(n.runs, spots, words);
    // a layer without any words is nothing
    if (!runs.length) return [{ op: "delete", id }];
    return [{ op: "update", id, props: { runs, ...fitText(n, runs) } }];
  });
  const written = lines.length ? await rewritten(s, page, lines) : [];
  return written && { count, ops: [...written, ...layers] };
}

// as one step back. says in how many places
export async function replaceAll(s: PdfSession, wanted: string, words: string, only?: Hit) {
  const ops: object[] = [];
  let count = 0;
  let refused = false;
  for (const page of s.pages) {
    if (only && only.page !== page.id) continue;
    const made = await replaceOn(s, page, wanted, words, only);
    refused ||= !made;
    ops.push(...(made?.ops ?? []));
    count += made?.count ?? 0;
  }
  if (ops.length) s.vp?.apply("Replace", ops);
  if (refused) sayCannot();
  return count;
}
