import { ReadDocResult, SYSTEM, tools } from "@arture/ai-client/tools";
import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import { convertToModelMessages, isStepCount, streamText } from "ai";
import { type ModelEnv, resolveModel } from "./model";

export interface Env extends ModelEnv {
  ArtureAgent: DurableObjectNamespace<ArtureAgent>;
  // comma separated origins of the web app, e.g. http://localhost:3000
  WEB_ORIGINS?: string;
  WS_TICKET_SECRET?: string;
}

// per document, so a stuck client or a script cannot run up the model bill
const TURNS_PER_HOUR = 30;

// the one place that knows the agent runtime; phase 2 swaps this for think
export class ArtureAgent extends AIChatAgent<Env> {
  override async onChatMessage(_done: unknown, options?: OnChatMessageOptions) {
    const resolved = resolveModel("worker", this.env);
    if (!resolved.ok) return new Response(resolved.error, { status: 503 });
    const now = Date.now();
    const recent = ((await this.ctx.storage.get<number[]>("turns")) ?? []).filter(
      (t) => now - t < 3_600_000,
    );
    if (recent.length >= TURNS_PER_HOUR)
      return new Response("Hourly limit reached for this design. Try again later.", {
        status: 429,
      });
    await this.ctx.storage.put("turns", [...recent, now]);
    // the browser sends the design with each request, which saves a read_doc round trip;
    // it goes after the fixed prompt so the cached prefix stays the same
    const doc = ReadDocResult.safeParse(options?.body?.doc);
    const system = doc.success
      ? `${SYSTEM}\n\nDesign when the user asked (same as read_doc; your edits since are in the tool results): ${JSON.stringify(doc.data)}`
      : SYSTEM;
    const result = streamText({
      maxOutputTokens: 4096,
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
      messages: await convertToModelMessages(this.messages),
      tools,
      stopWhen: isStepCount(8),
    });
    return result.toUIMessageStreamResponse();
  }
}
