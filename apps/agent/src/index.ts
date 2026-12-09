import { routeAgentRequest } from "agents";
import type { Env } from "./runtime";

export { ArtureAgent } from "./runtime";

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/health") return Response.json({ ok: true });
    return (await routeAgentRequest(request, env)) ?? new Response("not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
