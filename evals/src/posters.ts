// plays poster briefs through the agent's real tools in a browser and saves what it made.
// needs the web app running (not production):
//   AI_LIVE=1 pnpm --filter @arture/evals posters -- --model=azure:gpt-5.4-mini jazz techno
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SYSTEM, tools, withDesign } from "@arture/ai-client";
import { liveModel, type ModelEnv } from "@arture/ai-client/models";
import { type Browser, chromium } from "@playwright/test";
import { generateText, isStepCount, type ModelMessage, type Tool, tool } from "ai";
import { POSTERS } from "./poster-briefs";

const ROOT = new URL("../../", import.meta.url).pathname;
const flag = (n: string, d = "") =>
  process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const base = flag("base", "http://localhost:3000");
const out = flag("out", join(ROOT, "evals/out/posters"));
const effort = flag("effort");
const env: Record<string, string> = {};
for (const f of [".env", ".env.local"])
  if (existsSync(join(ROOT, f)))
    for (const line of readFileSync(join(ROOT, f), "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (m?.[2]) env[m[1]!] = m[2].trim().replace(/^(["'])(.*)\1$/, "$2");
    }

type Lab = NonNullable<Window["lab"]>;
declare global {
  interface Window {
    lab?: {
      start(w: number, h: number, bg?: string): string;
      tool(name: string, input: unknown): Promise<unknown>;
      look(): Promise<{ ok: boolean; image?: string }>;
      layers(): unknown[];
    };
  }
}

async function play(browser: Browser, spec: string, id: string) {
  const brief = POSTERS[id]!;
  const live = liveModel(spec, env as ModelEnv);
  if (!live.ok) throw new Error(live.error);
  const page = await browser.newPage();
  const t0 = Date.now();
  const log: string[] = [];
  try {
    await page.goto(`${base}/app/_design/lab`);
    await page.locator("html[data-lab=ready]").waitFor({ state: "attached", timeout: 60_000 });
    await page.evaluate(([w, h]) => window.lab!.start(w!, h!), [brief.w, brief.h]);
    const call = (name: string, input: unknown) =>
      page.evaluate(([n, i]) => window.lab!.tool(n as string, i), [name, input] as const);
    const kit: Record<string, Tool> = {};
    for (const [name, t] of Object.entries(tools))
      kit[name] = tool({
        ...t,
        execute: async (input: unknown) => {
          const r = (await call(name, input)) as Record<string, unknown>;
          const bad = r.error ?? (r.errors as unknown[] | undefined)?.length;
          log.push(
            `${((Date.now() - t0) / 1000).toFixed(0)}s ${name} ${JSON.stringify(input).slice(0, name === "apply_ops" ? 60 : 200)}${bad ? ` !! ${JSON.stringify(r.error ?? r.errors).slice(0, 400)}` : ""}`,
          );
          return r;
        },
      } as Tool);
    const run = await generateText({
      model: live.model,
      system: withDesign(SYSTEM, await call("read_doc", {})),
      prompt: brief.prompt,
      tools: kit,
      stopWhen: isStepCount(40),
      maxOutputTokens: 32_000,
      ...(effort && { providerOptions: { azure: { reasoningEffort: effort } } }),
      // older pictures are dropped as the agent runtime does
      prepareStep: ({ messages }) => ({ messages: fresh(messages) }),
    });
    const shot = await page.evaluate(() => window.lab!.look() as ReturnType<Lab["look"]>);
    const layers = await page.evaluate(() => window.lab!.layers());
    const name = join(out, `${id}.${spec.split(":").pop()}${effort && `-${effort}`}`);
    mkdirSync(out, { recursive: true });
    if (shot.image) writeFileSync(`${name}.jpg`, Buffer.from(shot.image.split(",")[1]!, "base64"));
    const u = run.totalUsage;
    const line = `${id} ${spec} ${((Date.now() - t0) / 1000).toFixed(0)}s steps ${run.steps.length} layers ${layers.length - 1} in ${u.inputTokens} cached ${u.inputTokenDetails?.cacheReadTokens ?? 0} out ${u.outputTokens}`;
    writeFileSync(`${name}.json`, JSON.stringify({ line, log, reply: run.text, layers }, null, 1));
    return line;
  } catch (e) {
    return `${id} ${spec} FAILED ${(e as Error).message.slice(0, 300)}\n  ${log.slice(-3).join("\n  ")}`;
  } finally {
    await page.close();
  }
}

function fresh(messages: ModelMessage[]) {
  let seen = 0;
  return messages
    .toReversed()
    .map((m) => {
      if (m.role !== "tool") return m;
      const content = m.content.map((c) => {
        if (c.type !== "tool-result" || c.output.type !== "content") return c;
        if (!c.output.value.some((v) => v.type === "file") || seen++ < 2) return c;
        const value = c.output.value.filter((v) => v.type !== "file");
        return { ...c, output: { ...c.output, value } };
      });
      return { ...m, content };
    })
    .toReversed();
}

if (process.env.AI_LIVE !== "1") throw new Error("live runs need AI_LIVE=1");
const ids = only.length ? only : Object.keys(POSTERS);
const jobs = flag("model", env.AI_ROLE_WORKER)
  .split(",")
  .flatMap((m) => ids.map((id) => [m, id] as const));
const browser = await chromium.launch({
  ...(process.env.PW_CHROMIUM_PATH && { executablePath: process.env.PW_CHROMIUM_PATH }),
});
const lanes = Math.min(Number(flag("lanes", "5")), jobs.length);
await Promise.all(
  Array.from({ length: lanes }, async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) console.log(await play(browser, ...j));
  }),
);
await browser.close();
