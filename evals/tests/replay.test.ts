import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { BRIEFS } from "../src/briefs";
import { type Recorded, replaying, runBrief } from "../src/harness";
import { score } from "../src/score";

const FIXTURES = new URL("../../fixtures/ai/", import.meta.url).pathname;
const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 5, text: 5, reasoning: undefined },
};
const call = (toolName: string, input: unknown): Recorded => ({
  content: [
    { type: "tool-call", toolCallId: `c_${toolName}`, toolName, input: JSON.stringify(input) },
  ],
  finishReason: { unified: "tool-calls", raw: undefined },
  usage,
  warnings: [],
});
const say = (text: string): Recorded => ({
  content: [{ type: "text", text }],
  finishReason: { unified: "stop", raw: undefined },
  usage,
  warnings: [],
});

describe("harness", () => {
  it("gives the model the design the way the browser sends it", async () => {
    let system = "";
    const model = new MockLanguageModelV4({
      doGenerate: async ({ prompt }) => {
        system = prompt[0]?.role === "system" ? prompt[0].content : "";
        return say("Done.");
      },
    });
    await runBrief(BRIEFS.find((b) => b.id === "quote-post")!, model);
    expect(system).toContain('"pageId":"ev0000000001"');
  });

  it("runs the tools against the page and scores the result", async () => {
    const brief = BRIEFS.find((b) => b.id === "quote-post")!;
    const text = (id: string, t: string, y: number) => ({
      op: "create",
      id,
      type: "text",
      parentId: "ev0000000001",
      text: t,
      props: { x: 96, y, w: 888 },
    });
    const ops = [
      text("tmp_q", "Make the obvious thing easy.", 380),
      text("tmp_c", "Arture team", 860),
    ];
    const run = await runBrief(
      brief,
      replaying([
        call("design_kit", { query: "calm minimal quote" }),
        call("apply_ops", { label: "Quote", ops }),
        say("Done."),
      ]),
    );
    expect(run.pageId).toBe("ev0000000001");
    expect(run.calls).toEqual([
      { name: "design_kit", ok: true },
      { name: "apply_ops", ok: true },
    ]);
    const s = score(brief, run.engine, run.pageId, run.calls);
    expect(s.checks.find((c) => c.name === "text obvious")?.pass).toBe(true);
    expect(s.checks.find((c) => c.name === "used_kit")?.pass).toBe(true);
    expect(s.checks.find((c) => c.name === "node_count")?.pass).toBe(false);
  });
});

const files = existsSync(FIXTURES) ? readdirSync(FIXTURES).filter((f) => f.endsWith(".json")) : [];
describe.skipIf(!files.length)("recorded fixtures", () => {
  it.each(files)("%s replays to its recorded score", async (f) => {
    const fx = JSON.parse(readFileSync(join(FIXTURES, f), "utf8"));
    const brief = BRIEFS.find((b) => b.id === fx.brief);
    expect(brief, fx.brief).toBeDefined();
    const run = await runBrief(brief!, replaying(fx.results));
    expect(score(brief!, run.engine, run.pageId, run.calls).score).toBe(fx.score);
  });
});
