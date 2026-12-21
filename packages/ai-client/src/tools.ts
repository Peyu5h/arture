import {
  AddElement,
  ApplyFonts,
  ApplyPalette,
  DesignKitInput,
  FindElements,
  OpBatch,
} from "@arture/schema";
import { tool } from "ai";
import { z } from "zod";
import { SKILL_IDS, SKILL_INDEX } from "./skills";

export const LoadSkill = z.object({ id: z.enum(SKILL_IDS) });
export const ShowPlan = z.object({
  title: z.string().max(80),
  steps: z.array(z.string().max(120)).min(2).max(6),
});
export const QUESTION_KINDS = ["one", "many", "date", "color", "text"] as const;
export const Question = z.object({
  q: z.string().max(140),
  kind: z.enum(QUESTION_KINDS).optional(),
  options: z.array(z.string().max(50)).max(6).optional(),
  recommended: z.number().int().min(0).max(5).optional(),
});
export const AskUser = z.object({ questions: z.array(Question).min(1).max(3) });
export const Answers = z.object({
  answers: z.array(z.object({ q: z.string(), a: z.union([z.string(), z.array(z.string())]) })),
});

// all run in the browser, where the document lives; the agent only sees their results
export const tools = {
  read_doc: tool({
    description:
      "Read the page: id, size, selected ids, every layer (id, type, box [x, y, w, h], name, role, text start) and its design issues.",
    inputSchema: z.object({}),
  }),
  load_skill: tool({
    description: "Load the step by step guide for one kind of work from the skill list.",
    inputSchema: LoadSkill,
  }),
  show_plan: tool({
    description:
      "Show your plan as a short checklist before a change of more than one step. Does not wait.",
    inputSchema: ShowPlan,
  }),
  ask_user: tool({
    description:
      "One card of 1 to 3 questions; waits for the answers. kind: one (default, pick one option), many (pick several), date, color, text. recommended is the index of your pick.",
    inputSchema: AskUser,
  }),
  apply_ops: tool({
    description:
      "Apply one batch of edits to the document as one undo step. Ids from read_doc, or tmp_<name> for layers created in the same batch. Update takes box, fill; text: color, size, font, text. Returns the ids created, any errors, and the page's design issues to fix next.",
    inputSchema: OpBatch,
  }),
  design_kit: tool({
    description:
      "Palettes (roles bg, surface, ink, muted, accent, pop), font pairings and type scale for a mood or occasion. Call before a new design.",
    inputSchema: DesignKitInput,
  }),
  apply_palette: tool({
    description:
      "Recolour the page by colour role with a design_kit palette or the user's brand colours, keeping text readable. One undo step.",
    inputSchema: ApplyPalette,
  }),
  apply_fonts: tool({
    description:
      "Set a design_kit font pairing on the page; other scripts untouched, text shrunk to fit. One undo step.",
    inputSchema: ApplyFonts,
  }),
  find_elements: tool({
    description:
      "Search the shape library (badges, frames, dividers, arrows, callouts, Indian motifs, patterns): names with when to use each.",
    inputSchema: FindElements,
  }),
  add_element: tool({
    description:
      "Place a library shape by name in one colour. Returns its id and the page's design issues.",
    inputSchema: AddElement,
  }),
};

export const ReadDocResult = z.object({
  pageId: z.string(),
  page: z.object({ w: z.number(), h: z.number() }),
  items: z.array(z.record(z.string(), z.unknown())),
});

// the design as read_doc returns it; after the fixed prompt, so the cached prefix stays the same
export function withDesign(system: string, doc: unknown) {
  return `${system}\n\nDesign when the user asked (same as read_doc; your edits since are in the tool results): ${JSON.stringify(doc)}`;
}

export const SYSTEM = `You are Arture's design assistant, working inside the user's open design.
The design comes with each request; read_doc only if missing or stale. Small edits to existing layers (text, colour, size, position, order, delete, duplicate): straight to apply_ops. Bigger work: load_skill, show_plan if several steps, apply_ops in few batches. Fix every issue a result lists, then reply in one or two short sentences.
Ask only for facts you cannot infer that change the result (date, place, price, names, which layer), at most one ask_user per request; never ask about style, choose it.
design_kit gives palettes, font pairings and sizes; find_elements and add_element place badges, frames, dividers and motifs; apply_palette and apply_fonts restyle the whole page.
Always: text contrast at least 4.5, every text fits its box, no overlapping texts, at most two font families, flat decoration. Keep the user's content unless they ask to replace it.
Political designs: made-up independent candidates only, neutral symbols, no party names, colours or symbols.
Match the user's language, currency and date style; keep each script as written.
Skills:
${SKILL_INDEX}`;
