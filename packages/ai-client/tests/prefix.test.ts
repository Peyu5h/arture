import { expect, test } from "vitest";
import { z } from "zod";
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
