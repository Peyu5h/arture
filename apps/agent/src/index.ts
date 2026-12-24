import { checkTicket } from "@arture/ai-client/ticket";
import { routeAgentRequest } from "agents";
import { relatedTo } from "./related";
import type { Env } from "./runtime";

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

export default {
  async fetch(request, env) {
    const { pathname, searchParams } = new URL(request.url);
    if (pathname === "/health") return Response.json({ ok: true });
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
    return (
      (await routeAgentRequest(request, env, {
        cors,
        onBeforeConnect: (r) => guard(r, env),
        onBeforeRequest: (r) => guard(r, env),
      })) ?? new Response("not found", { status: 404 })
    );
  },
} satisfies ExportedHandler<Env>;
