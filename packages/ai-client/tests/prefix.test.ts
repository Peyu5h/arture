import { expect, test } from "vitest";
import { z } from "zod";
import { LOOKS } from "../src/piece";
import { PIECES } from "../src/piece/kinds";
import { piecePrompt } from "../src/piece/prompt";
import { SKILL_IDS } from "../src/skills";
import { SYSTEM, tools } from "../src/tools";

// the static prefix (system prompt and tool schemas) is paid on every call; about 4 characters a token
test("the static prompt prefix stays under its ceiling", () => {
  const schemas = Object.entries(tools).map(([name, t]) => ({
    name,
    description: t.description,
    input: z.toJSONSchema(t.inputSchema as z.ZodType),
  }));
  const chars = SYSTEM.length + JSON.stringify(schemas).length;
  expect(chars).toBeLessThan(14_000);
});

test("every skill in the index loads and the tool names stay stable", () => {
  expect(Object.keys(tools)).toEqual([
    "read_doc",
    "load_skill",
    "show_plan",
    "ask_user",
    "apply_ops",
    "look",
    "find_photos",
    "edit_photo",
    "design_kit",
    "apply_palette",
    "apply_fonts",
    "find_elements",
    "add_element",
  ]);
  for (const id of SKILL_IDS) expect(SYSTEM).toContain(`- ${id}: `);
});

// what comes on top of it for a new piece: the guide of its kind, never all of them
test("the guide for one piece stays small and is chosen by code", () => {
  const page = { w: 1250, h: 1750 };
  for (const kind of PIECES)
    for (const { id } of LOOKS[kind]) {
      const text = piecePrompt({ kind, look: id }, "", page);
      expect([kind, id, text.length < 5_200]).toEqual([kind, id, true]);
      expect(text).not.toMatch(/undefined|\{\w+\}/);
    }
});
