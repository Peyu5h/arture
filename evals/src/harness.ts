import type { LanguageModelV4, LanguageModelV4Middleware } from "@ai-sdk/provider";
import { runTool, SYSTEM, tools, withDesign } from "@arture/ai-client";
import { Engine } from "@arture/engine";
import {
  generateText,
  isStepCount,
  type LanguageModel,
  type Tool,
  tool,
  wrapLanguageModel,
} from "ai";
import { MockLanguageModelV4 } from "ai/test";
import type { Brief } from "./briefs";

export type Recorded = Awaited<ReturnType<LanguageModelV4["doGenerate"]>>;
export type Call = { name: string; ok: boolean };
export type Step = { input: number; cached: number; output: number };

// runs one brief to the end against an in-memory engine, the way the browser runs the tools
export async function runBrief(brief: Brief, model: LanguageModel) {
  const engine = new Engine();
  let n = 0;
  engine.newId = () => `ev${String(++n).padStart(10, "0")}`;
  const pageId = engine.addPage(brief.page.w, brief.page.h, brief.page.bg);
  await brief.setup?.(engine, pageId);
  const calls: Call[] = [];
  const live: Record<string, Tool> = {};
  // no canvas, photo search or photo edits here; the poster bench covers those in a real browser
  const { look: _, find_photos: __, edit_photo: ___, ...plain } = tools;
  for (const [name, t] of Object.entries(plain))
    live[name] = tool({
      description: t.description,
      inputSchema: t.inputSchema,
      execute: async (input: unknown) => {
        const out = runTool(engine, pageId, name, input);
        calls.push({ name, ok: !("ok" in out) || out.ok !== false });
        return out;
      },
    } as Tool);
  const r = await generateText({
    model,
    // as the browser does: the design rides along with the request
    system: withDesign(SYSTEM, runTool(engine, pageId, "read_doc", {})),
    prompt: brief.prompt,
    tools: live,
    stopWhen: isStepCount(20),
  });
  const steps: Step[] = r.steps.map((s) => ({
    input: s.usage.inputTokens ?? 0,
    cached: s.usage.inputTokenDetails?.cacheReadTokens ?? 0,
    output: s.usage.outputTokens ?? 0,
  }));
  return { engine, pageId, calls, steps, reply: r.text };
}

// wraps a live model so every response is kept for replay
export function recording(model: LanguageModelV4, log: Recorded[], pauseMs = 0) {
  const middleware: LanguageModelV4Middleware = {
    specificationVersion: "v4",
    wrapGenerate: async ({ doGenerate }) => {
      // free tiers allow a few requests a minute
      if (pauseMs && log.length) await new Promise((r) => setTimeout(r, pauseMs));
      const result = await doGenerate();
      log.push({ ...result, request: undefined, response: undefined });
      return result;
    },
  };
  return wrapLanguageModel({ model, middleware });
}

export function replaying(log: Recorded[]) {
  return new MockLanguageModelV4({ doGenerate: log });
}
