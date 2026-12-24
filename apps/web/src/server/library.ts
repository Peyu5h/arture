import { DIMS, question, related } from "@arture/assets/semantic";
import { Hono } from "hono";
import { z } from "zod";

const Query = z.object({ q: z.string().trim().min(1).max(80) });
const Reply = z.object({
  data: z.tuple([z.object({ embedding: z.array(z.number()).length(DIMS) })]),
});
const KEEP = 500;
const asked = new Map<string, number[]>();

async function embed(q: string) {
  const { AZURE_OPENAI_ENDPOINT: url, AZURE_OPENAI_API_KEY: key } = process.env;
  if (!url || !key) throw new Error("no embedding key");
  const r = await fetch(`${url.replace(/\/+$/, "")}/openai/v1/embeddings`, {
    method: "POST",
    headers: { "content-type": "application/json", "api-key": key },
    body: JSON.stringify({ model: "text-embedding-3-large", input: question(q), dimensions: DIMS }),
    signal: AbortSignal.timeout(1500),
  });
  if (!r.ok) throw new Error(`embeddings ${r.status}`);
  return Reply.parse(await r.json()).data[0].embedding;
}

// what a search is about, for a panel that already shows its matches by name. a failure is a
// plain answer, not an error status: the panel carries on without it
export const library = new Hono().get("/related", async (c) => {
  const query = Query.safeParse(c.req.query());
  if (!query.success) return c.json({ ok: false as const, error: query.error.message }, 400);
  const q = query.data.q.toLowerCase();
  try {
    const vector = asked.get(q) ?? (await embed(q));
    if (asked.size >= KEEP) asked.clear();
    asked.set(q, vector);
    c.header("Cache-Control", "public, max-age=86400, s-maxage=2592000");
    return c.json({ ok: true as const, ...related(vector) });
  } catch (e) {
    return c.json({ ok: false as const, error: e instanceof Error ? e.message : String(e) });
  }
});
