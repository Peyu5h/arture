import type { ModelEnv } from "@arture/ai-client/models";
import { DIMS, question, related, scorer } from "@arture/assets/semantic";
import { BITS, SLUGS } from "@arture/templates/vectors";
import { z } from "zod";

const Query = z.string().trim().min(1).max(80);
const Reply = z.object({
  data: z.tuple([z.object({ embedding: z.array(z.number()).length(DIMS) })]),
});

async function embed(q: string, { AI_LIVE, ...env }: ModelEnv) {
  const { AZURE_OPENAI_ENDPOINT: url, AZURE_OPENAI_API_KEY: key } = env;
  if (AI_LIVE !== "1" || !url || !key) throw new Error("no embedding model");
  const r = await fetch(`${url.replace(/\/+$/, "")}/openai/v1/embeddings`, {
    method: "POST",
    headers: { "content-type": "application/json", "api-key": key },
    body: JSON.stringify({ model: "text-embedding-3-large", input: question(q), dimensions: DIMS }),
    signal: AbortSignal.timeout(1500),
  });
  if (!r.ok) throw new Error(`embeddings ${r.status}`);
  return Reply.parse(await r.json()).data[0].embedding;
}

// the ideas, shapes and templates a search is about. a failure is a plain answer: the panel
// carries on with matches by name
export async function relatedTo(q: string | null, env: ModelEnv) {
  const query = Query.safeParse(q);
  if (!query.success)
    return Response.json({ ok: false, error: query.error.message }, { status: 400 });
  try {
    const top = scorer(await embed(query.data.toLowerCase(), env));
    return Response.json({ ok: true, ...related(top), templates: top(BITS, SLUGS, 12) });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) });
  }
}
