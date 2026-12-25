import { expect, test } from "vitest";
import { z } from "zod";
import { FACES } from "../../src/faces";
import { FONTS, VIDEO_SYSTEM, videoTools } from "../../src/video/tools";

// paid on every step, and apart from the design agent's
test("the video prompt and its tools stay under their ceiling", () => {
  const schemas = Object.entries(videoTools).map(([name, t]) => ({
    name,
    description: t.description,
    input: z.toJSONSchema(t.inputSchema as z.ZodType),
  }));
  const chars = VIDEO_SYSTEM.length + JSON.stringify(schemas).length;
  console.log(
    chars,
    VIDEO_SYSTEM.length,
    schemas.map((s) => JSON.stringify(s).length),
    videoTools.edit_timeline.description,
  );
  expect(chars).toBeLessThan(9_000);
});

test("the fonts it is told of are there", () => {
  const known = new Set<string>(FACES.map((f) => f.family));
  expect(FONTS.filter((f) => !known.has(f))).toEqual([]);
});
