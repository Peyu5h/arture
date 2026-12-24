import { Directions, houseDirections } from "@arture/ai-client/approaches";
import { ReadDocResult, SYSTEM, tools, withDesign } from "@arture/ai-client/tools";
import { AIChatAgent, type OnChatMessageOptions } from "@cloudflare/ai-chat";
import { MessageType } from "@cloudflare/ai-chat/types";
import type { Connection } from "agents";
import {
  convertToModelMessages,
  createTextStreamResponse,
  isStepCount,
  type LanguageModelUsage,
  Output,
  streamText,
  toTextStream,
  type UIMessage,
} from "ai";
import type { Allowance } from "./allowance";
import { DirectionsRequest, DraftRequest, directorPrompt, draftPrompt } from "./draft";
import { type ModelEnv, type Role, resolveModel } from "./model";
import { called, freshPictures, isBigWork, nextTool, steps, wantsDrawing } from "./turns";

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

const tokens =
  (model: string) =>
  ({ usage }: { usage: LanguageModelUsage }) =>
    console.log(
      JSON.stringify({
        model,
        in: usage.inputTokens,
        out: usage.outputTokens,
        cached: usage.inputTokenDetails?.cacheReadTokens,
      }),
    );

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

  // a page asks for its history and then connects: an answer that ended in between would be cut off
  override onConnect(connection: Connection) {
    if (this._openChatTurns().length || !this.messages.length) return;
    const type = MessageType.CF_AGENT_CHAT_MESSAGES;
    connection.send(JSON.stringify({ type, messages: this.messages, connect: true }));
  }

  // one model step. the tools have no execute here, so the stream ends at a tool call and the
  // browser runs it and comes back
  private async step(
    role: Role,
    system: string,
    messages: UIMessage[],
    // photo: it starts by looking for one
    // again: the same step has just failed
    work: { designing: boolean; photo: boolean; again?: boolean; signal?: AbortSignal | undefined },
  ) {
    const resolved = resolveModel(role, this.env);
    if (!resolved.ok) return new Response(resolved.error, { status: 503 });
    const needsPhoto = (m: UIMessage[]) =>
      resolved.id !== "mock" && work.photo && !called(m, "find_photos");
    const result = streamText({
      model: resolved.model,
      system,
      messages: await convertToModelMessages(freshPictures(messages), { tools }),
      tools,
      // past the limit the agent must wrap up in words
      toolChoice:
        steps(messages) >= MAX_STEPS
          ? "none"
          : needsPhoto(messages)
            ? { type: "tool", toolName: "find_photos" }
            : work.designing
              ? nextTool(messages, work.again)
              : "auto",
      stopWhen: isStepCount(8),
      reasoning: "low",
      // eight times the longest design step seen
      maxOutputTokens: 8_000,
      ...(work.signal && { abortSignal: work.signal }),
      onStepFinish: tokens(resolved.id),
    });
    return result.toUIMessageStreamResponse();
  }

  // POST .../directions: what each of the three should make, streamed as it is decided
  private async directions(request: Request) {
    const body = DirectionsRequest.safeParse(await request.json().catch(() => null));
    if (!body.success) return new Response("bad directions request", { status: 400 });
    const limited = await this.spend("draftSteps");
    if (limited) return limited;
    const { brief, page, seen } = body.data;
    const resolved = resolveModel(await this.designer(), this.env);
    if (!resolved.ok) return new Response(resolved.error, { status: 503 });
    if (resolved.id === "mock")
      return Response.json({ ...page, directions: houseDirections(seen) });
    const { stream } = streamText({
      model: resolved.model,
      system: directorPrompt(body.data),
      prompt: brief,
      output: Output.object({ schema: Directions }),
      reasoning: "low",
      maxOutputTokens: 4_000,
      abortSignal: request.signal,
      onStepFinish: tokens(resolved.id),
    });
    // as an event stream nothing on the way holds it back until it is whole
    const headers = { "Content-Type": "text/event-stream" };
    return createTextStreamResponse({ stream: toTextStream({ stream }), headers });
  }

  // POST .../draft: a step of one of the three designers behind "show me options"
  override async onRequest(request: Request) {
    const { pathname } = new URL(request.url);
    if (request.method !== "POST") return super.onRequest(request);
    if (pathname.endsWith("/directions")) return this.directions(request);
    if (!pathname.endsWith("/draft")) return super.onRequest(request);
    const body = DraftRequest.safeParse(await request.json().catch(() => null));
    if (!body.success) return new Response("bad draft request", { status: 400 });
    const limited = await this.spend("draftSteps");
    if (limited) return limited;
    const { messages, direction, again = false } = body.data;
    return this.step(await this.designer(), draftPrompt(body.data), messages, {
      designing: true,
      photo: direction.hero === "photo",
      again,
      signal: request.signal,
    });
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
    const designing = blank || design;
    const role = await this.designer();
    // the fast model draws things badly and forgets to look for a photo
    const fast = role === "worker" || this.env.AI_ROLE_PRO === this.env.AI_ROLE_WORKER;
    return this.step(role, system, this.messages, {
      designing,
      photo: fast && blank && design && !wantsDrawing(this.messages),
      signal: options?.abortSignal,
    });
  }

  // the strong model, while there is some left for today
  private async designer(): Promise<Role> {
    const { AI_ROLE_PRO, Allowance, DESIGN_STEPS_PER_DAY } = this.env;
    if (!AI_ROLE_PRO) return "worker";
    return (await Allowance.getByName("site").take(DESIGN_STEPS_PER_DAY)) ? "pro" : "worker";
  }
}
