import { routeAgentRequest } from "agents";
import type { Env } from "./runtime";

export { ArtureAgent } from "./runtime";

// only the web app may talk to the agent; ticket auth per connection comes with phase 2
const allowed = (env: Env, origin: string | null) =>
  !!origin &&
  (env.WEB_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .includes(origin);

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/health") return Response.json({ ok: true });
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
      (await routeAgentRequest(request, env, { cors })) ??
      new Response("not found", { status: 404 })
    );
  },
} satisfies ExportedHandler<Env>;
