import { expect, test } from "vitest";
import { z } from "zod";
import { SYSTEM, tools } from "../src/tools";

// the static prefix (system prompt and tool schemas) is paid on every call; about 4 characters a token
test("the static prompt prefix stays under its ceiling", () => {
  const schemas = Object.entries(tools).map(([name, t]) => ({
    name,
    description: t.description,
    input: z.toJSONSchema(t.inputSchema as z.ZodType),
  }));
  const chars = SYSTEM.length + JSON.stringify(schemas).length;
  expect(chars).toBeLessThan(10_000);
});
