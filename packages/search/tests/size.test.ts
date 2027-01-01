import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { ModuleKind, ScriptTarget, transpile } from "typescript";
import { expect, it } from "vitest";
import { build, search } from "../src";

it("stays small", () => {
  const src = new URL("../src/", import.meta.url);
  // meaning is an entry of its own, read with its table
  const engine = readdirSync(src).filter((f) => f !== "meaning.ts");
  const code = engine.map((f) =>
    transpile(readFileSync(new URL(f, src), "utf8"), {
      module: ModuleKind.ESNext,
      target: ScriptTarget.ES2023,
      removeComments: true,
    }),
  );
  // not even minified
  expect(gzipSync(code.join("")).length).toBeLessThan(4096);
});

it("answers in a few milliseconds from ten thousand entries", () => {
  const syllables = "ba ce di fo gu ha je ki lo mu na pe ri so tu va we xi yo zu".split(" ");
  let seed = 7;
  const next = (n: number) => {
    seed = (seed * 16807) % 2147483647;
    return seed % n;
  };
  const word = () => Array.from({ length: 2 + next(3) }, () => syllables[next(20)]).join("");
  const words = Array.from({ length: 6000 }, word);
  const some = (n: number) => Array.from({ length: n }, () => words[next(next(2) ? 300 : 6000)]!);
  const docs = Array.from({ length: 10_000 }, (_, i) => ({
    id: String(i),
    fields: { title: some(3).join(" "), tags: some(6) },
    facets: { kind: String(i % 8) },
  }));
  const index = build(docs, { title: 8, tags: 4 });
  search(index, "warm up");
  const queries = [
    words[1]!,
    `${words[2]} ${words[3]}`,
    "bace",
    `${words[9]!.slice(0, 3)}q`,
    "bafo di",
  ];
  const times = queries.flatMap((q) =>
    Array.from({ length: 7 }, () => {
      const t = performance.now();
      search(index, q);
      return performance.now() - t;
    }),
  );
  const middle = times.sort((a, b) => a - b)[times.length >> 1]!;
  console.log(`median ${middle.toFixed(1)} ms, slowest ${times.at(-1)!.toFixed(1)} ms`);
  // 2 to 4 on a free machine. a busy one may be slower
  expect(middle).toBeLessThan(15);
});
