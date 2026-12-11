import { OpBatch } from "@arture/schema";
import { tool } from "ai";
import { z } from "zod";

// both run in the browser, where the document lives; the agent only sees their results
export const tools = {
  read_doc: tool({
    description:
      "Read the current page: its id and size, and an outline of every layer (id, type, box [x, y, w, h], name, role, first 80 characters of text). Call this before editing.",
    inputSchema: z.object({}),
  }),
  apply_ops: tool({
    description:
      "Apply one batch of edits to the document as one undo step. Ids from read_doc, or tmp_<name> for layers created in the same batch. Returns the ids created and any errors to fix.",
    inputSchema: OpBatch,
  }),
};

export const ReadDocResult = z.object({
  pageId: z.string(),
  page: z.object({ w: z.number(), h: z.number() }),
  items: z.array(z.record(z.string(), z.unknown())),
});

export const SYSTEM = `You are Arture's design assistant, working inside the user's open design.
Read the page with read_doc before changing it, then make the change with apply_ops in as few batches as you can.
Keep the user's content unless they ask to replace it. Reply in one or two short sentences saying what changed.
Most users are in India: prices are in rupees (₹), dates read 14 Nov 2026, and text in Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati or Punjabi stays in its own script. Reply in the language the user writes in.`;
