import { checkTicket } from "@arture/ai-client/ticket";
import { routeAgentRequest } from "agents";
import { KINDS } from "./open-work";
import { relatedTo } from "./related";
import type { Env } from "./runtime";
import { canHear, transcribe } from "./speech";

export { Allowance } from "./allowance";
export { ArtureAgent } from "./runtime";

// only the web app may talk to the agent, and only with a ticket it signed for a session
const allowed = (env: Env, origin: string | null) =>
  !!origin &&
  (env.WEB_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .includes(origin);

async function guard(req: Request, env: Env) {
  if (!env.WS_TICKET_SECRET) return new Response("agent not configured", { status: 503 });
  const t = await checkTicket(env.WS_TICKET_SECRET, new URL(req.url).searchParams.get("ticket"));
  if (!t.ok) return new Response(t.error, { status: 401 });
}

async function speech(req: Request, env: Env) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  // asked before anyone has a session, and says only whether the panel should offer it
  if (req.method === "GET") return Response.json({ ok: true, ready: canHear(env) });
  if (req.method !== "POST") return new Response("not found", { status: 404 });
  const refused = await guard(req, env);
  if (refused) return refused;
  // the ticket has just been checked, so its first part is who sent this
  const user = new URL(req.url).searchParams.get("ticket")!.split(".")[0]!;
  const count = (name: string) => env.Allowance.getByName(`speech:${name}`);
  return transcribe(req, env, count(user), count("site"));
}

export default {
  async fetch(request, env) {
    const { pathname, searchParams } = new URL(request.url);
    // a page asks what it can work on: the web app may be newer than what runs here
    if (pathname === "/health")
      return Response.json(
        { ok: true, kinds: KINDS },
        { headers: { "Access-Control-Allow-Origin": "*" } },
      );
    if (pathname === "/related")
      return (await guard(request, env)) ?? relatedTo(searchParams.get("q"), env);
    const origin = request.headers.get("origin");
    if (origin && !allowed(env, origin)) return new Response("origin not allowed", { status: 403 });
    const cors = origin
      ? {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          Vary: "Origin",
        }
      : false;
    if (pathname === "/transcribe") {
      const r = await speech(request, env);
      for (const [k, v] of Object.entries(cors || {})) r.headers.set(k, v);
      return r;
    }
    return (
      (await routeAgentRequest(request, env, {
        cors,
        onBeforeConnect: (r) => guard(r, env),
        onBeforeRequest: (r) => guard(r, env),
      })) ?? new Response("not found", { status: 404 })
    );
  },
} satisfies ExportedHandler<Env>;
