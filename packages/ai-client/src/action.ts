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

// a filled file to begin from, found by what it is for
export const Template = z.object({
  find: z.string().optional().describe("what it is for, in any words"),
  use: z.string().optional().describe("the id of a found one; only an empty file takes it"),
});
export const template = tool({
  description:
    "Ready files to begin from. find lists the closest with their ids, use fills the empty file. For a new file where one fits; then change it to what the person said.",
  inputSchema: Template,
});
