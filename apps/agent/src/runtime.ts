import { SYSTEM, tools } from "@arture/ai-client/tools";
import { AIChatAgent } from "@cloudflare/ai-chat";
import { convertToModelMessages, isStepCount, streamText } from "ai";
import { type ModelEnv, resolveModel } from "./model";

export interface Env extends ModelEnv {
  ArtureAgent: DurableObjectNamespace<ArtureAgent>;
  // comma separated origins of the web app, e.g. http://localhost:3000
  WEB_ORIGINS?: string;
}

// the one place that knows the agent runtime; phase 2 swaps this for think
export class ArtureAgent extends AIChatAgent<Env> {
  override async onChatMessage() {
    const resolved = resolveModel("worker", this.env);
    if (!resolved.ok) return new Response(resolved.error, { status: 503 });
    const result = streamText({
      model: resolved.model,
      system: SYSTEM,
      messages: await convertToModelMessages(this.messages),
      tools,
      stopWhen: isStepCount(8),
    });
    return result.toUIMessageStreamResponse();
  }
}
