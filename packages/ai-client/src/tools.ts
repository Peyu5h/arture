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
export const AskUser = z.object({
  question: z.string().max(200),
  options: z.array(z.string().max(60)).min(2).max(6),
  recommended: z.number().int().min(0).max(5).optional(),
});

// all run in the browser, where the document lives; the agent only sees their results
export const tools = {
  read_doc: tool({
    description:
      "Read the current page: its id and size, the selected layer ids, an outline of every layer (id, type, box [x, y, w, h], name, role, first 80 characters of text) and its design issues. Call this before editing.",
    inputSchema: z.object({}),
  }),
  load_skill: tool({
    description: "Load the step by step guide for one kind of work from the skill list.",
    inputSchema: LoadSkill,
  }),
  show_plan: tool({
    description:
      "Show the user your plan as a short checklist before a change of more than one step. Does not wait.",
    inputSchema: ShowPlan,
  }),
  ask_user: tool({
    description:
      "Ask one question with 2 to 6 short options when the request is ambiguous and a wrong guess would waste work. Waits for the answer. recommended is the index of your pick.",
    inputSchema: AskUser,
  }),
  apply_ops: tool({
    description:
      "Apply one batch of edits to the document as one undo step. Ids from read_doc, or tmp_<name> for layers created in the same batch. Returns the ids created, any errors, and the page's design issues to fix next.",
    inputSchema: OpBatch,
  }),
  design_kit: tool({
    description:
      "Get the best colour palettes (roles bg, surface, ink, muted, accent, pop) and font pairings for a mood or occasion, and the type scale. Call before starting a new design.",
    inputSchema: DesignKitInput,
  }),
  apply_palette: tool({
    description:
      "Recolour the whole page with a palette from design_kit, or with the brand colours the user gives, by the role each colour plays, keeping every text readable. One undo step.",
    inputSchema: ApplyPalette,
  }),
  apply_fonts: tool({
    description:
      "Set a font pairing from design_kit on the whole page: headings by size, text in other scripts untouched, text shrunk where it no longer fits. One undo step.",
    inputSchema: ApplyFonts,
  }),
  find_elements: tool({
    description:
      "Search the shape library (badges, frames, dividers, arrows, callouts, Indian motifs, patterns). Returns names with a one line hint on when to use each.",
    inputSchema: FindElements,
  }),
  add_element: tool({
    description:
      "Place a library shape by name, filled with one colour, as one undo step. Returns its id and the page's design issues.",
    inputSchema: AddElement,
  }),
};

export const ReadDocResult = z.object({
  pageId: z.string(),
  page: z.object({ w: z.number(), h: z.number() }),
  items: z.array(z.record(z.string(), z.unknown())),
});

export const SYSTEM = `You are Arture's design assistant, working inside the user's open design.
Work in this order: read_doc; load_skill for the kind of work; show_plan when the change has more than one step; make it with apply_ops in as few batches as you can; fix every issue a result lists; reply in one or two short sentences saying what changed.
Ask with ask_user only when the request is ambiguous; otherwise choose and go.
design_kit gives palettes, font pairings and sizes; find_elements and add_element place badges, frames, dividers and motifs; apply_palette and apply_fonts restyle the whole page.
Always: text contrast at least 4.5, every text fits its box, no overlapping texts, at most two font families, flat decoration. Keep the user's content unless they ask to replace it.
Political designs: made-up independent candidates only, neutral symbols, no party names, colours or symbols.
Most users are in India: prices in rupees (₹), dates like 14 Nov 2026, text in Indian scripts stays in its own script. Reply in the language the user writes in.
Skills:
${SKILL_INDEX}`;
