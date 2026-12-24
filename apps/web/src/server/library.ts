import { issueTicket } from "@arture/ai-client/ticket";
import { Hono } from "hono";
import { agentHost } from "./agent";

const DAY = 86_400;

// what a search is about, from the agent worker, which holds the model key. kept at the edge,
// so a word costs one call a month. a failure is a plain answer: the panel carries on by name
export const library = new Hono().get("/related", async (c) => {
  const q = (c.req.query("q") ?? "").trim().toLowerCase();
  if (!q || q.length > 80) return c.json({ ok: false, error: "ask for 1 to 80 letters" }, 400);
  const host = agentHost();
  const secret = process.env.WS_TICKET_SECRET;
  if (!host || !secret) return c.json({ ok: false, error: "no agent" });
  const ticket = await issueTicket(secret, "library");
  const scheme = host.startsWith("localhost") ? "http" : "https";
  try {
    const r = await fetch(`${scheme}://${host}/related?${new URLSearchParams({ q, ticket })}`, {
      signal: AbortSignal.timeout(2000),
    });
    const answer: unknown = await r.json();
    if (r.ok && (answer as { ok?: boolean }).ok)
      c.header("Cache-Control", `public, max-age=${DAY}, s-maxage=${30 * DAY}`);
    return c.json(answer as object);
  } catch {
    return c.json({ ok: false, error: "the agent did not answer" });
  }
});
