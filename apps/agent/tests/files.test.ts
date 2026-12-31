import { expect, it } from "vitest";
import { z } from "zod";
import { FILES } from "../src/files";
import { KINDS, openWork } from "../src/open-work";

it.each(Object.entries(FILES))("a %s has its own prompt and tools", (kind, { system, tools }) => {
  const work = openWork({ kind, doc: "the file" });
  expect(KINDS).toContain(kind);
  expect(work).toMatchObject({ kind, blank: false, with: tools });
  expect(work.system.startsWith(system)).toBe(true);
  expect(work.system.endsWith("the file")).toBe(true);
  // it is paid on every step
  const schemas = Object.values<{ inputSchema: unknown }>(tools).map((t) =>
    z.toJSONSchema(t.inputSchema as z.ZodType, { io: "input" }),
  );
  expect(system.length + JSON.stringify(schemas).length).toBeLessThan(15_000);
});
