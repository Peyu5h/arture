import { AIChatAgent } from "@cloudflare/ai-chat";
import { convertToModelMessages, streamText } from "ai";
import { type ModelEnv, resolveModel } from "./model";

export interface Env extends ModelEnv {
  ArtureAgent: DurableObjectNamespace<ArtureAgent>;
}

// the one place that knows the agent runtime; phase 2 swaps this for think
export class ArtureAgent extends AIChatAgent<Env> {
  override async onChatMessage() {
    const resolved = resolveModel("worker", this.env);
    if (!resolved.ok) return new Response(resolved.error, { status: 503 });
    const result = streamText({
      model: resolved.model,
      system: "You are Arture's design assistant.",
      messages: await convertToModelMessages(this.messages),
    });
    return result.toUIMessageStreamResponse();
  }
}
