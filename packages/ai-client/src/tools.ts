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

// both run in the browser, where the document lives; the agent only sees their results
export const tools = {
  read_doc: tool({
    description:
      "Read the current page: its id and size, an outline of every layer (id, type, box [x, y, w, h], name, role, first 80 characters of text) and its design issues. Call this before editing.",
    inputSchema: z.object({}),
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
Read the page with read_doc before changing it, then make the change with apply_ops in as few batches as you can. For a new design call design_kit first and use one palette and one pairing; use find_elements and add_element for badges, frames, dividers and motifs; apply_palette and apply_fonts restyle an existing design.
House rules: one headline, one supporting line, one call to action. Text keeps 4.5% of the short side from every edge. Sizes as fractions of the short side: display 0.12, title 0.075, heading 0.05, body 0.032, caption 0.024 at least. Two font families, three at most. Contrast at least 4.5 against what is behind the text. Every text fits its box, no texts overlap. Flat shapes, no shadows or gradients on decoration. Fix every issue a tool result lists before you finish.
Political designs: made-up independent candidates only, neutral symbols, no party names, colours or symbols.
Keep the user's content unless they ask to replace it. Reply in one or two short sentences saying what changed.
Most users are in India: prices are in rupees (₹), dates read 14 Nov 2026, and text in Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati or Punjabi stays in its own script. Reply in the language the user writes in.`;
