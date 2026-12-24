import { Direction, houseDirections } from "@arture/ai-client";
import { parsePartialJson } from "ai";
import { z } from "zod";
import { agentTicket } from "./ticket";

export type Line = { host: string; docId: string };
// the line may still be on its way
type Soon = Line | Promise<Line>;
// longer than a model has ever thought between two words
const PATIENCE = 45_000;
const TICKET_LIFE = 5 * 60_000;

let ticket: { at: number; got: Promise<Record<string, string>> } | undefined;
// one ticket for a round of drafts, not one a step
function pass() {
  if (!ticket || Date.now() - ticket.at > TICKET_LIFE)
    ticket = { at: Date.now(), got: agentTicket() };
  return ticket.got.then((t) => {
    if (!t.ticket) ticket = undefined;
    return t.ticket ?? "";
  });
}

// a request to the agent of a design by its short path. an answer that goes quiet is a failed
// one, or a stuck draft would look busy for ever
export function agentFetch(at: Soon, patience = PATIENCE): typeof fetch {
  return async (path, init) => {
    const { host, docId } = await at;
    const scheme = host.startsWith("localhost") ? "http" : "https";
    const root = `${scheme}://${host}/agents/arture-agent/${encodeURIComponent(docId)}`;
    const quiet = new AbortController();
    const late = () => quiet.abort(new Error("timed out"));
    let timer = setTimeout(late, patience);
    const signal = init?.signal ? AbortSignal.any([init.signal, quiet.signal]) : quiet.signal;
    const r = await fetch(`${root}${path}?ticket=${encodeURIComponent(await pass())}`, {
      ...init,
      // plain text is posted without asking first
      headers: { "Content-Type": "text/plain" },
      signal,
    });
    const alive = new TransformStream({
      transform(chunk, out) {
        clearTimeout(timer);
        timer = setTimeout(late, patience);
        out.enqueue(chunk);
      },
      flush: () => clearTimeout(timer),
    });
    return new Response(r.body?.pipeThrough(alive), r);
  };
}

// a plan in json that is read while it is written. over: this is all of it
export async function readPlan(
  at: Soon,
  path: string,
  body: object,
  each: (plan: unknown, over: boolean) => void,
  signal: AbortSignal,
) {
  const r = await agentFetch(at, 20_000)(path, {
    method: "POST",
    body: JSON.stringify(body),
    signal,
  });
  if (!r.ok || !r.body) throw new Error(await r.text());
  const words = r.body.pipeThrough(new TextDecoderStream()).getReader();
  for (let text = ""; ; ) {
    const { done, value = "" } = await words.read();
    text += value;
    each((await parsePartialJson(text)).value, done);
    if (done) return;
  }
}

export type Size = { w: number; h: number };
const Told = z.object({
  w: z.number().min(200).max(4000),
  h: z.number().min(200).max(4000),
  directions: z.array(z.unknown()).default([]),
});

// asks the director for three directions and hands over each as soon as it is written. whatever
// goes wrong, three come: ours stand in for what is missing
export async function direct(
  at: Line,
  ask: { brief: string; page: Size; seen: string[] },
  each: (d: Direction, size: Size) => void,
  signal: AbortSignal,
) {
  let n = 0;
  let size = ask.page;
  const read = (plan: unknown, over: boolean) => {
    const told = Told.safeParse(plan).data;
    if (!told) return;
    size = { w: told.w, h: told.h };
    // the last one is still being written
    const done = told.directions.slice(0, over ? 3 : -1);
    for (; n < done.length; n++) each(Direction.parse(done[n]), size);
  };
  try {
    await readPlan(at, "/directions", ask, read, signal);
  } catch (e) {
    if (signal.aborted) return;
    console.warn("no directions", e);
  }
  for (const d of houseDirections(ask.seen).slice(n)) each(d, size);
}
