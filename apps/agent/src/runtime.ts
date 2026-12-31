import { Directions, houseDirections } from "@arture/ai-client/approaches";
import { DeckLook, Outline } from "@arture/ai-client/deck";
import { houseLook } from "@arture/ai-client/deck-house";
import { slideTools } from "@arture/ai-client/deck-tools";
import { tools } from "@arture/ai-client/tools";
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
  type ToolSet,
  toTextStream,
  type UIMessage,
} from "ai";
import type { z } from "zod";
import type { Allowance } from "./allowance";
import { DirectionsRequest, DraftRequest, directorPrompt, draftPrompt } from "./draft";
import { type ModelEnv, type Role, resolveModel } from "./model";
import { openWork } from "./open-work";
import { LookRequest, lookPrompt, OutlineRequest, outlinePrompt } from "./outline";
import { mockOutline } from "./script-deck";
import { SlideRequest, slidePrompt } from "./slide";
import { called, freshPictures, isBigWork, nextTool, steps, wantsDrawing } from "./turns";
import { write } from "./writing";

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
type Work = {
  designing: boolean;
  // it starts by looking for one
  photo: boolean;
  // the same step has just failed
  again?: boolean;
  signal?: AbortSignal | undefined;
  // the tools it may use, all of them when left out
  with?: ToolSet;
};
const PATHS = new Set(["directions", "draft", "outline", "look", "slide", "write"]);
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
  private async step(role: Role, system: string, messages: UIMessage[], work: Work) {
    const resolved = resolveModel(role, this.env);
    if (!resolved.ok) return new Response(resolved.error, { status: 503 });
    const needsPhoto = (m: UIMessage[]) =>
      resolved.id !== "mock" && work.photo && !called(m, "find_photos");
    const hands = work.with ?? tools;
    const result = streamText({
      model: resolved.model,
      system,
      messages: await convertToModelMessages(freshPictures(messages), { tools: hands }),
      tools: hands,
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

  // an answer in json that is read while it is written
  private async plan<T extends z.ZodType>(
    request: Request,
    schema: T,
    system: string,
    prompt: string,
    // what the scripted model says
    mock: () => z.input<T>,
  ) {
    const limited = await this.spend("draftSteps");
    if (limited) return limited;
    const resolved = resolveModel(await this.designer(), this.env);
    if (!resolved.ok) return new Response(resolved.error, { status: 503 });
    if (resolved.id === "mock") return Response.json(mock());
    const { stream } = streamText({
      model: resolved.model,
      system,
      prompt,
      output: Output.object({ schema }),
      reasoning: "low",
      maxOutputTokens: 12_000,
      abortSignal: request.signal,
      onStepFinish: tokens(resolved.id),
    });
    // as an event stream nothing on the way holds it back until it is whole
    const headers = { "Content-Type": "text/event-stream" };
    return createTextStreamResponse({ stream: toTextStream({ stream }), headers });
  }

  // work that is not part of the conversation: three directions for a brief and the steps of the
  // designers who follow them, and a deck, from its outline to each slide
  override async onRequest(request: Request) {
    const path = new URL(request.url).pathname.split("/").at(-1)!;
    if (request.method !== "POST" || !PATHS.has(path)) return super.onRequest(request);
    const json = await request.json().catch(() => null);
    const bad = () => new Response(`bad ${path} request`, { status: 400 });
    if (path === "write") {
      const { Allowance } = this.env;
      const who = new URL(request.url).searchParams.get("ticket")?.split(".")[0];
      const mine = Allowance.getByName(`write:${who}`);
      const site = Allowance.getByName("write:site");
      return write(json, this.env, { mine, site }, () => this.designer(), request.signal);
    }
    if (path === "directions") {
      const r = DirectionsRequest.safeParse(json).data;
      if (!r) return bad();
      return this.plan(request, Directions, directorPrompt(r), r.brief, () => ({
        ...r.page,
        directions: houseDirections(r.seen),
      }));
    }
    if (path === "outline") {
      const r = OutlineRequest.safeParse(json).data;
      if (!r) return bad();
      return this.plan(request, Outline, outlinePrompt(r), r.brief, () => mockOutline(r));
    }
    if (path === "look") {
      const r = LookRequest.safeParse(json).data;
      if (!r) return bad();
      return this.plan(request, DeckLook, lookPrompt(r), r.brief, () => houseLook(r.seen));
    }
    if (path === "draft") {
      const r = DraftRequest.safeParse(json).data;
      if (!r) return bad();
      return this.draw(request, draftPrompt(r), r, { photo: r.direction.hero === "photo" });
    }
    const r = SlideRequest.safeParse(json).data;
    if (!r) return bad();
    // photos are looked for while the slide waits for its turn
    const photo = !!r.slide.photo && !r.photos;
    return this.draw(request, slidePrompt(r), r, { photo, with: slideTools });
  }

  // a step of somebody who draws on a page of their own
  private async draw(
    { signal }: Request,
    system: string,
    { messages, again = false }: Pick<DraftRequest, "messages" | "again">,
    work: Pick<Work, "photo" | "with">,
  ) {
    const limited = await this.spend("draftSteps");
    if (limited) return limited;
    const how = { ...work, designing: true, again, signal };
    return this.step(await this.designer(), system, messages, how);
  }

  override async onChatMessage(_done: unknown, options?: OnChatMessageOptions) {
    // a request continues after every browser tool; only the request itself counts
    if (!options?.continuation) {
      const limited = await this.spend("turns");
      if (limited) return limited;
    }
    const open = openWork(options?.body, this.messages);
    const { kind, system, blank, messages, with: hands } = open;
    const design = isBigWork(this.messages);
    const role = await this.designer();
    // the fast model draws things badly and forgets to look for a photo
    const fast = role === "worker" || this.env.AI_ROLE_PRO === this.env.AI_ROLE_WORKER;
    return this.step(role, system, messages, {
      with: hands,
      designing: kind === "design" && (blank || design),
      photo: open.photo ?? (fast && blank && design && !wantsDrawing(this.messages)),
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
