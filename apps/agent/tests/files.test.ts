import { Comment, EditDoc } from "@arture/ai-client/doc";
import { expect, it } from "vitest";
import { z } from "zod";
import { FILES } from "../src/files";
import { KINDS, openWork } from "../src/open-work";
import { nextStep } from "../src/script";

const step = (kind: string, ask: string, done?: string) =>
  nextStep([
    { role: "system", content: openWork({ kind, doc: "the file" }).system },
    { role: "user", content: [{ type: "text", text: ask }] },
    ...(done
      ? [
          {
            role: "tool" as const,
            content: [
              {
                type: "tool-result" as const,
                toolCallId: "c",
                toolName: done,
                output: { type: "json" as const, value: { ok: true } },
              },
            ],
          },
        ]
      : []),
  ]);
const asked = (kind: string, ask: string) => {
  const p = step(kind, ask).find((s) => s.type === "tool-call");
  return { name: p?.toolName, input: JSON.parse(p?.input ?? "null") };
};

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
  expect(system.length + JSON.stringify(schemas).length).toBeLessThan(11_000);
});

it("the scripted one writes, shortens and reviews a page", () => {
  expect(EditDoc.safeParse(asked("doc", "A plan").input).success).toBe(true);
  expect(EditDoc.safeParse(asked("doc", "Make it shorter").input).success).toBe(true);
  expect(Comment.safeParse(asked("doc", "Review it").input).success).toBe(true);
  expect(asked("doc", "What can you do?").name).toBe("ask_user");
  expect(JSON.stringify(step("doc", "A plan", "edit_doc"))).toContain("Done.");
});
