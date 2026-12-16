import { runTool } from "@arture/ai-client";
import { SYSTEM, tools } from "@arture/ai-client/tools";
import { copyOps, Engine } from "@arture/engine";
import { isStepCount, type LanguageModel, streamText, type Tool, tool } from "ai";
import { z } from "zod";

export const DraftRequest = z.object({
  brief: z.string().trim().min(1).max(500),
  pageId: z.string().min(1),
  page: z.object({
    w: z.number().positive().max(10_000),
    h: z.number().positive().max(10_000),
    bg: z.string().default("#ffffff"),
  }),
});
export type DraftRequest = z.infer<typeof DraftRequest>;

// three directions far enough apart that the options look different
const DIRECTIONS = [
  ["Bold", "big confident type, strong colour, tight layout"],
  ["Calm", "generous space, light background, one accent colour"],
  ["Editorial", "serif headline, warm muted palette, clear hierarchy"],
] as const;

const RULES = `
You are making one of three draft options the user will pick from; the other two are made separately.
Make exactly one design that fills the whole page. Never ask questions; choose.
Use design_kit for the direction, build the design in one or two apply_ops batches, then reply "done".`;

const ASK =
  /^\s*(?:(?:give|show|make|send|create|design)(?:\s+me)?\s+)?(?:(?:some|a few|few|several|\d+|two|three|four|five)\s+)?(?:different\s+)?(?:options|variants|versions|ideas|alternatives|choices|drafts)\s*(?:for|of|:)\s*/i;

// "three options for a jazz poster" would otherwise get three posters on every draft's page
export function subject(brief: string) {
  return brief.replace(ASK, "").trim() || brief;
}

// one draft on a throwaway page; the result is create ops aimed at the user's real page
async function draft(
  model: LanguageModel,
  req: DraftRequest,
  [name, style]: (typeof DIRECTIONS)[number],
) {
  const engine = new Engine();
  const pageId = engine.addPage(req.page.w, req.page.h, req.page.bg);
  const live: Record<string, Tool> = {};
  for (const [toolName, t] of Object.entries(tools)) {
    if (toolName === "ask_user") continue;
    live[toolName] = tool({
      description: t.description,
      inputSchema: t.inputSchema,
      execute: async (input: unknown) => runTool(engine, pageId, toolName, input),
    } as Tool);
  }
  const run = streamText({
    model,
    system: SYSTEM + RULES,
    prompt: `${subject(req.brief)}\nDirection: ${name}, ${style}.`,
    tools: live,
    stopWhen: isStepCount(10),
    maxOutputTokens: 4096,
  });
  await run.consumeStream();
  const page = engine.store.get(pageId);
  return {
    label: name,
    background: page?.type === "page" ? page.background : req.page.bg,
    ops: copyOps(engine.store, pageId, req.pageId),
  };
}

export function drafts(model: LanguageModel, req: DraftRequest) {
  return Promise.all(DIRECTIONS.map((d) => draft(model, req, d)));
}
