import type { LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { Answers } from "@arture/ai-client/ask";
import { z } from "zod";
import { call, type results, streamed, text } from "./script-parts";

type Result = ReturnType<typeof results>[number];
const Edited = z.object({ ok: z.boolean(), results: z.string().optional() });
const json = (r: Result) => (r.output.type === "json" ? r.output.value : null);

const COSTS = [
  ["Item", "Cost"],
  ["Rent", "$900"],
  ["Food", "$320"],
  ["Travel", "$140"],
];
const HEAD = { bold: true, fill: "#eceae4" } as const;

// asks when the message is a question, sorts, draws or adds up the table it makes for anything else
export function sheetStep(ask: string, last: Result | undefined): LanguageModelV4StreamPart[] {
  const edit = (label: string, batch: object) => streamed("edit_sheet", { label, ...batch });
  const table = (title: string) =>
    edit(title, {
      writes: [{ at: "A1", rows: COSTS }],
      styles: [{ at: "A1:B1", style: HEAD }],
      freeze: 1,
    });
  if (last?.toolName === "ask_user")
    return table([Answers.safeParse(json(last)).data?.answers[0]?.a ?? "Costs"].flat().join(" "));
  if (last) {
    const { ok = false, results: came } = Edited.safeParse(json(last)).data ?? {};
    return text(`${ok ? "Done" : "That did not work"}.${came ? ` ${came}.` : ""} (offline model)`);
  }
  if (ask.endsWith("?"))
    return call("ask_user", {
      questions: [{ q: "A table of what?", options: ["Costs", "Hours"] }],
    });
  if (/\bsort\b/i.test(ask))
    return edit("Sort by cost", { sort: { at: "A2:B4", by: "B", down: true } });
  if (/\bchart\b/i.test(ask))
    return edit("Draw the costs", { charts: [{ type: "columns", at: "A1:B4", title: "Costs" }] });
  if (/\btotal\b/i.test(ask))
    return edit("Add a total", { writes: [{ at: "A5", rows: [["Total", "=SUM(B2:B4)"]] }] });
  if (/\bhighlight\b/i.test(ask))
    return edit("Mark what costs much", {
      rules: [{ at: "B2:B4", when: "more", to: "300", style: { fill: "#fbe3df" } }],
    });
  if (/\bsummary\b/i.test(ask))
    return edit("Add up by item", { summary: { at: "A1:B4", rows: "A", value: "B", how: "sum" } });
  return table("Make a table");
}
