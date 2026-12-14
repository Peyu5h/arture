import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { LanguageModelV4 } from "@ai-sdk/provider";
import { liveModel, type ModelEnv, roleSpec } from "@arture/ai-client/models";
import type { Engine } from "@arture/engine";
import { BRIEFS } from "./briefs";
import { type Recorded, recording, replaying, runBrief } from "./harness";
import { score } from "./score";

const ROOT = new URL("../../", import.meta.url).pathname;
const FIXTURES = join(ROOT, "fixtures/ai");
const OUT = join(ROOT, "evals/out");
const SPEND = join(ROOT, ".ai-spend.json");
// usd per million tokens in and out; google roles run on the free tier
const PRICE: Record<string, [number, number]> = {
  "google:gemini-2.5-flash": [0, 0],
  "google:gemini-2.5-flash-lite": [0, 0],
  "gateway:openai/gpt-5-mini": [0.25, 2],
  // azure deployments, keyed by deployment name; openai list prices
  "azure:gpt-5-nano": [0.05, 0.4],
  "azure:gpt-5-mini": [0.25, 2],
  "azure:gpt-4.1-nano": [0.1, 0.4],
  "azure:gpt-4.1-mini": [0.4, 1.6],
  "azure:gpt-4o-mini": [0.15, 0.6],
  // no published price known here; a deliberately high ceiling so the daily cap errs safe
  "azure:gpt-5.4-mini": [0.75, 4.5],
};

const args = process.argv.slice(2);
const live = args.includes("--live");
const only = args.filter((a) => !a.startsWith("--"));
const local = join(ROOT, ".env.local");
const env: ModelEnv & { AI_LIVE_DAILY_CAP_USD?: string } = {
  ...parseEnv(readFileSync(join(ROOT, ".env"), "utf8")),
  ...(existsSync(local) ? parseEnv(readFileSync(local, "utf8")) : {}),
};

async function main() {
  const spec = roleSpec("worker", { ...env, AI_LIVE: process.env.AI_LIVE });
  if (live && spec === "mock") return fail("live runs need AI_LIVE=1 and AI_ROLE_WORKER");
  const price = PRICE[spec];
  if (live && !price) return fail(`no price for ${spec}; add it before a live run`);
  const cap = Number(env.AI_LIVE_DAILY_CAP_USD ?? process.env.AI_LIVE_DAILY_CAP_USD ?? 2);
  const spent = todaySpend();
  if (live && spent >= cap) return fail(`daily cap reached: ${spent.toFixed(4)} of ${cap} USD`);

  const rows: string[] = [];
  let tokensIn = 0;
  let tokensOut = 0;
  for (const brief of BRIEFS.filter((b) => !only.length || only.includes(b.id))) {
    const file = join(FIXTURES, `${brief.id}.json`);
    let log: Recorded[] = [];
    let model: LanguageModelV4;
    if (live) {
      const m = liveModel(spec, env);
      if (!m.ok) return fail(m.error);
      model = recording(m.model as LanguageModelV4, log, 7000);
    } else {
      if (!existsSync(file)) {
        rows.push(`| ${brief.id} | missing fixture | | | |`);
        continue;
      }
      log = JSON.parse(readFileSync(file, "utf8")).results;
      model = replaying(log);
    }
    try {
      const run = await runBrief(brief, model);
      const s = score(brief, run.engine, run.pageId, run.calls);
      for (const [i, st] of run.steps.entries())
        console.log(
          `${brief.id} step ${i + 1}: in ${st.input} cached ${st.cached} out ${st.output}`,
        );
      tokensIn += run.steps.reduce((a, st) => a + st.input, 0);
      tokensOut += run.steps.reduce((a, st) => a + st.output, 0);
      const misses = s.checks
        .filter((c) => !c.pass)
        .map((c) => c.name + (c.detail ? ` (${c.detail})` : ""));
      rows.push(
        `| ${brief.id} | ${s.score} | ${run.steps.length} | ${run.calls.map((c) => c.name).join(", ")} | ${misses.join("; ")} |`,
      );
      mkdirSync(OUT, { recursive: true });
      writeFileSync(
        join(OUT, `${brief.id}.json`),
        JSON.stringify(clip(run.engine, run.pageId, brief.page)),
      );
      if (live) {
        mkdirSync(FIXTURES, { recursive: true });
        const fixture = {
          brief: brief.id,
          model: spec,
          recorded: today(),
          score: s.score,
          results: log,
        };
        writeFileSync(file, `${JSON.stringify(fixture, null, 1)}\n`);
      }
    } catch (e) {
      rows.push(`| ${brief.id} | error | | | ${(e as Error).message.slice(0, 160)} |`);
    }
  }
  const usd = live && price ? (tokensIn * price[0] + tokensOut * price[1]) / 1e6 : 0;
  if (live) addSpend(usd);
  const report = [
    `## ${live ? "live" : "replay"} ${new Date().toISOString().slice(0, 16)} (${live ? spec : "fixtures"})`,
    "",
    "| brief | score | steps | tools | failed checks |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
    "",
    `Tokens in ${tokensIn}, out ${tokensOut}. Cost ${usd.toFixed(4)} USD, today ${(spent + usd).toFixed(4)} of ${cap}.`,
    "",
  ].join("\n");
  console.log(report);
  const results = join(ROOT, "evals/results");
  mkdirSync(results, { recursive: true });
  const path = join(results, `${today()}.md`);
  writeFileSync(
    path,
    (existsSync(path) ? readFileSync(path, "utf8") : `# Evals ${today()}\n\n`) + report,
  );
}

// the editor's clipboard format, so a result can be pasted into the app to look at
function clip(engine: Engine, pageId: string, page: { w: number; h: number; bg: string }) {
  const snap = (id: string): unknown => {
    const { id: _, parentId: __, index: ___, type, ...props } = engine.store.get(id)!;
    return { type, props, children: engine.store.childIds(id).map(snap) };
  };
  return { arture: 1, from: "eval", page, roots: engine.store.childIds(pageId).map(snap) };
}

function today() {
  return new Date().toISOString().slice(0, 10);
}
function todaySpend() {
  if (!existsSync(SPEND)) return 0;
  const s = JSON.parse(readFileSync(SPEND, "utf8"));
  return s.date === today() ? Number(s.usd) : 0;
}
function addSpend(usd: number) {
  writeFileSync(SPEND, JSON.stringify({ date: today(), usd: todaySpend() + usd }));
}
function parseEnv(text: string) {
  const out: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (m?.[2]) out[m[1]!] = m[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  return out;
}
function fail(message: string) {
  console.error(`eval: ${message}`);
  process.exitCode = 1;
}

await main();
