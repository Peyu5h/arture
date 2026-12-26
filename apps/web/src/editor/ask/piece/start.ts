import type { Sample } from "@arture/ai-client/piece";
import type { Engine } from "@arture/engine";
import { z } from "zod";
import { ensureFont } from "@/lib/font-catalogue";
import { images } from "@/lib/images";
import { soon } from "../look";

export type Start = { slug: string; title: string; ids: string[]; samples: Sample[] };
export const Started = z.object({ slug: z.string(), title: z.string() });

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
// how long a design takes to appear, back to front
const DRAWN = 1400;

// lays a finished design from the library on the empty page, for the agent to make theirs
export async function layStart(engine: Engine, page: string, slug: string) {
  const { getTemplate, hug, opsOf } = await import("@arture/templates");
  const { applyAll } = await import("@arture/engine");
  const t = getTemplate(slug);
  if (!t) return undefined;
  const ops = await opsOf(t);
  const props = ops.flatMap((o) => (o.op === "create" ? [o.props as Record<string, unknown>] : []));
  const all = (key: string) =>
    [...new Set(props.map((p) => p[key]))].filter((x): x is string => typeof x === "string");
  await soon(Promise.all([...all("font").map(ensureFont), ...all("asset").map(images.load)]), 5000);
  const theirs = new Set(engine.store.pages().map((p) => p.id));
  const ids = { page };
  engine.history.beginGroup();
  const step = Math.ceil(ops.length / 24);
  for (let i = 0; i < ops.length; i += step) {
    if (!engine.store.has(page)) break;
    applyAll(engine, { label: `Start from ${t.title}`, ops: ops.slice(i, i + step) }, { ids });
    await pause((DRAWN * step) / ops.length);
  }
  hug(engine, `Start from ${t.title}`);
  engine.history.endGroup();
  if (!engine.store.has(page)) return undefined;
  const pages = engine.store.pages().map((p) => p.id);
  const made = pages
    .filter((p) => p === page || !theirs.has(p))
    .flatMap((p) => engine.store.descendants(p));
  const samples = made.flatMap((id) => {
    const n = engine.store.get(id);
    if (n?.type !== "text") return [];
    return [{ id, name: n.name ?? "Text", words: n.runs.map((r) => r.text).join("") }];
  });
  return { slug, title: t.title, ids: made, samples } satisfies Start;
}
