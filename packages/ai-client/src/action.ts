import { tool } from "ai";
import { z } from "zod";

// the buttons and menus of an editor that need nobody to go on with, by their ids
export const DoAction = z.object({
  id: z.string().optional(),
  on: z.string().optional().describe("what to choose first, by its name or id"),
});
export const doAction = tool({
  description: "Anything else this editor has a button for. Without an id it lists them.",
  inputSchema: DoAction,
});
