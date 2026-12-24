import { ReadDocResult, SYSTEM, tools, withDesign } from "@arture/ai-client/tools";
import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import { convertToModelMessages, isStepCount, streamText } from "ai";
import { DraftRequest, drafts } from "./drafts";
import { type ModelEnv, resolveModel } from "./model";
import { freshPictures, steps } from "./pictures";

export interface Env extends ModelEnv {
  ArtureAgent: DurableObjectNamespace<ArtureAgent>;
  // comma separated origins of the web app, e.g. http://localhost:3000
  WEB_ORIGINS?: string;
  WS_TICKET_SECRET?: string;
}

// per document, so a stuck client or a script cannot run up the model bill
const TURNS_PER_HOUR = 60;
const MAX_STEPS = 40;

// the one place that knows the agent runtime; phase 2 swaps this for think
export class ArtureAgent extends AIChatAgent<Env> {
  // counts turns against the hourly limit; a refusal comes back as the response to send
  private async spend(n: number) {
    const now = Date.now();
    const recent = ((await this.ctx.storage.get<number[]>("turns")) ?? []).filter(
      (t) => now - t < 3_600_000,
    );
    if (recent.length + n > TURNS_PER_HOUR)
      return new Response("Hourly limit reached for this design. Try again later.", {
        status: 429,
      });
    await this.ctx.storage.put("turns", [...recent, ...Array(n).fill(now)]);
    return null;
  }

  // POST .../drafts: three options for an empty page, built here and returned as ops
  override async onRequest(request: Request) {
    if (request.method !== "POST" || !new URL(request.url).pathname.endsWith("/drafts"))
      return super.onRequest(request);
    const body = DraftRequest.safeParse(await request.json().catch(() => null));
    if (!body.success)
      return Response.json({ ok: false, error: "bad draft request" }, { status: 400 });
    const resolved = resolveModel("worker", this.env);
    if (!resolved.ok) return Response.json({ ok: false, error: resolved.error }, { status: 503 });
    const limited = await this.spend(3);
    if (limited) return limited;
    return Response.json({ ok: true, drafts: await drafts(resolved.model, body.data) });
  }

  override async onChatMessage(_done: unknown, options?: OnChatMessageOptions) {
    const resolved = resolveModel("worker", this.env);
    if (!resolved.ok) return new Response(resolved.error, { status: 503 });
    // a request continues after every browser tool; only the request itself counts
    if (!options?.continuation) {
      const limited = await this.spend(1);
      if (limited) return limited;
    }
    // the browser sends the design with each request, which saves a read_doc round trip;
    // it goes after the fixed prompt so the cached prefix stays the same
    const doc = ReadDocResult.safeParse(options?.body?.doc);
    const system = doc.success ? withDesign(SYSTEM, doc.data) : SYSTEM;
    const result = streamText({
      maxOutputTokens: 32_000,
      onStepFinish: ({ usage }) =>
        console.log(
          JSON.stringify({
            model: resolved.id,
            in: usage.inputTokens,
            out: usage.outputTokens,
            cached: usage.inputTokenDetails?.cacheReadTokens,
          }),
        ),
      model: resolved.model,
      system,
      messages: await convertToModelMessages(freshPictures(this.messages), { tools }),
      tools,
      // enough for a design with several looks; past it the agent must wrap up in words
      toolChoice: steps(this.messages) < MAX_STEPS ? "auto" : "none",
      stopWhen: isStepCount(8),
    });
    return result.toUIMessageStreamResponse();
  }
}
