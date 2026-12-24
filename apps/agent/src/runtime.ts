import { ReadDocResult, SYSTEM, tools, withDesign } from "@arture/ai-client/tools";
import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import { convertToModelMessages, isStepCount, streamText, type UIMessage } from "ai";
import type { Allowance } from "./allowance";
import { DraftRequest, draftPrompt } from "./draft";
import { type ModelEnv, type Role, resolveModel } from "./model";
import { freshPictures, isBigWork, steps, unfinished } from "./turns";

export interface Env extends ModelEnv {
  ArtureAgent: DurableObjectNamespace<ArtureAgent>;
  Allowance: DurableObjectNamespace<Allowance>;
  // model steps a day on the strong model, across the site
  DESIGN_STEPS_PER_DAY: number;
  // comma separated origins of the web app, e.g. http://localhost:3000
  WEB_ORIGINS?: string;
  WS_TICKET_SECRET?: string;
}

// per document and hour, so a stuck client or a script cannot run up the model bill. a draft's
// history comes from the browser, so its steps are counted rather than its requests
const HOURLY = { turns: 60, draftSteps: 600 };
// tool steps per request: enough for a design with several looks
const MAX_STEPS = 40;

// the one place that knows the agent runtime; phase 2 swaps this for think
export class ArtureAgent extends AIChatAgent<Env> {
  // counts one use against the hourly limit; a refusal comes back as the response to send
  private async spend(what: keyof typeof HOURLY) {
    const now = Date.now();
    const recent = ((await this.ctx.storage.get<number[]>(what)) ?? []).filter(
      (t) => now - t < 3_600_000,
    );
    if (recent.length >= HOURLY[what])
      return new Response("Hourly limit reached for this design. Try again later.", {
        status: 429,
      });
    await this.ctx.storage.put(what, [...recent, now]);
    return null;
  }

  // one model step. the tools have no execute here, so the stream ends at a tool call and the
  // browser runs it and comes back
  private async step(
    role: Role,
    system: string,
    messages: UIMessage[],
    { design, signal }: { design: boolean; signal?: AbortSignal | undefined },
  ) {
    const resolved = resolveModel(role, this.env);
    if (!resolved.ok) return new Response(resolved.error, { status: 503 });
    const result = streamText({
      model: resolved.model,
      system,
      messages: await convertToModelMessages(freshPictures(messages), { tools }),
      tools,
      // past the limit the agent must wrap up in words
      toolChoice:
        steps(messages) >= MAX_STEPS
          ? "none"
          : design && unfinished(messages)
            ? "required"
            : "auto",
      stopWhen: isStepCount(8),
      // a layout is thought through first; quick edits answer at once
      ...(role === "pro" && { reasoning: "medium" as const }),
      maxOutputTokens: 32_000,
      ...(signal && { abortSignal: signal }),
      onStepFinish: ({ usage }) =>
        console.log(
          JSON.stringify({
            model: resolved.id,
            in: usage.inputTokens,
            out: usage.outputTokens,
            cached: usage.inputTokenDetails?.cacheReadTokens,
          }),
        ),
    });
    return result.toUIMessageStreamResponse();
  }

  // POST .../draft: a step of one of the three designers behind "show me options"
  override async onRequest(request: Request) {
    if (request.method !== "POST" || !new URL(request.url).pathname.endsWith("/draft"))
      return super.onRequest(request);
    const body = DraftRequest.safeParse(await request.json().catch(() => null));
    if (!body.success) return new Response("bad draft request", { status: 400 });
    const limited = await this.spend("draftSteps");
    if (limited) return limited;
    const { messages } = body.data;
    const { signal } = request;
    const role = await this.designer();
    return this.step(role, draftPrompt(body.data), messages, { design: true, signal });
  }

  override async onChatMessage(_done: unknown, options?: OnChatMessageOptions) {
    // a request continues after every browser tool; only the request itself counts
    if (!options?.continuation) {
      const limited = await this.spend("turns");
      if (limited) return limited;
    }
    // the browser sends the design with each request, which saves a read_doc round trip;
    // it goes after the fixed prompt so the cached prefix stays the same
    const doc = ReadDocResult.safeParse(options?.body?.doc);
    const system = doc.success ? withDesign(SYSTEM, doc.data) : SYSTEM;
    const blank = doc.success && doc.data.items.length === 0;
    const design = isBigWork(this.messages);
    const role = blank || design ? await this.designer() : "worker";
    return this.step(role, system, this.messages, { design, signal: options?.abortSignal });
  }

  // quick edits stay on the fast model; designing gets the strong one while there is some left
  private async designer(): Promise<Role> {
    const { AI_ROLE_PRO, Allowance, DESIGN_STEPS_PER_DAY } = this.env;
    if (!AI_ROLE_PRO) return "worker";
    return (await Allowance.getByName("site").take(DESIGN_STEPS_PER_DAY)) ? "pro" : "worker";
  }
}
