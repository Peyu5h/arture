import { runTool } from "@arture/ai-client";
import { SYSTEM, tools, withDesign } from "@arture/ai-client/tools";
import { applyOps, copyOps, Engine } from "@arture/engine";
import { designKit, PAIRINGS, PALETTES, restyle, SCALE } from "@arture/templates";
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
Use the palette and fonts given (no design_kit), build the design in one or two apply_ops batches, then reply "done".`;

const ASK =
  /^\s*(?:(?:give|show|make|send|create|design)(?:\s+me)?\s+)?(?:(?:some|a few|few|several|\d+|two|three|four|five)\s+)?(?:different\s+)?(?:options|variants|versions|ideas|alternatives|choices|drafts)\s*(?:for|of|:)\s*/i;

// "three options for a jazz poster" would otherwise get three posters on every draft's page
export function subject(brief: string) {
  return brief.replace(ASK, "").trim() || brief;
}

// a different palette and pairing per direction, ranked for the brief; latin unless it is written in an indian script
export function seeds(brief: string) {
  const script = /[\u0900-\u0dff]/.test(brief) ? undefined : "latin";
  const used = new Set<string>();
  const pick = <T extends { id: string }>(ranked: readonly T[], all: readonly T[]) => {
    const x = [...ranked, ...all].find((c) => !used.has(c.id))!;
    used.add(x.id);
    return x;
  };
  return DIRECTIONS.map(([, style]) => {
    const kit = designKit(`${brief} ${style}`, script);
    return {
      palette: pick(kit.palettes, PALETTES),
      pairing: pick(
        kit.pairings,
        PAIRINGS.filter((x) => !script || x.script === script),
      ),
    };
  });
}

// one draft on a throwaway page; the result is create ops aimed at the user's real page
async function draft(
  model: LanguageModel,
  req: DraftRequest,
  [name, style]: (typeof DIRECTIONS)[number],
  { palette: c, pairing: f }: ReturnType<typeof seeds>[number],
) {
  const engine = new Engine();
  const pageId = engine.addPage(req.page.w, req.page.h, req.page.bg);
  const short = Math.min(req.page.w, req.page.h);
  const sizes = Object.entries(SCALE).map(([k, x]) => `${k} ${Math.round(x * short)}`);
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
    system: withDesign(SYSTEM + RULES, runTool(engine, pageId, "read_doc", {})),
    prompt: `${subject(req.brief)}
Direction: ${name}, ${style}.
Colours: background ${c.bg}, surface ${c.surface}, ink ${c.ink}, muted ${c.muted}, accent ${c.accent}, pop ${c.pop}.
Fonts: ${f.display.family} ${f.display.weight} for headlines, ${f.text.family} ${f.text.weight} for the rest.
Sizes in px: ${sizes.join(", ")}; the headline is display.`,
    tools: live,
    stopWhen: isStepCount(10),
    maxOutputTokens: 4096,
  });
  await run.consumeStream();
  // colours are safe to settle afterwards; fonts are not, since the worker cannot measure text
  applyOps(engine, { label: c.name, ops: restyle(engine.store, pageId, c) });
  const page = engine.store.get(pageId);
  return {
    label: name,
    background: page?.type === "page" ? page.background : req.page.bg,
    ops: copyOps(engine.store, pageId, req.pageId),
  };
}

export function drafts(model: LanguageModel, req: DraftRequest) {
  const s = seeds(subject(req.brief));
  return Promise.all(DIRECTIONS.map((d, i) => draft(model, req, d, s[i]!)));
}
