import { EditSheet } from "@arture/ai-client/sheet";
import { SHEET_SYSTEM } from "@arture/ai-client/sheet-tools";
import { expect, it } from "vitest";
import { openWork } from "../src/open-work";
import { nextStep } from "../src/script";

const doc = 'sheet "Budget" (open), empty\nchosen: A1';
const { system } = openWork({ kind: "sheet", doc });
const step = (ask: string, value?: object) =>
  nextStep([
    { role: "system", content: system },
    { role: "user", content: [{ type: "text", text: ask }] },
    ...(value
      ? [
          {
            role: "tool" as const,
            content: [
              {
                type: "tool-result" as const,
                toolCallId: "c",
                toolName: "edit_sheet",
                output: { type: "json" as const, value: value as never },
              },
            ],
          },
        ]
      : []),
  ]);

it("gives a sheet its own prompt and tools", () => {
  const work = openWork({ kind: "sheet", doc });
  expect(work).toMatchObject({ kind: "sheet", blank: false });
  expect(work.system.startsWith(SHEET_SYSTEM)).toBe(true);
  expect(work.system.endsWith(doc)).toBe(true);
  expect(Object.keys(work.with)).toEqual(["read_sheet", "edit_sheet", "ask_user"]);
});

it.each(["A budget", "Sort it", "A chart", "Add a total"])("the scripted one answers %s", (ask) => {
  const edit = step(ask).find((p) => p.type === "tool-call");
  expect(EditSheet.safeParse(JSON.parse(edit?.input ?? "")).success).toBe(true);
  const said = step(ask, { ok: true, results: "B5 $6" });
  expect(JSON.stringify(said)).toContain("$6");
});
