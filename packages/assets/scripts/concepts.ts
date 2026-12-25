// writes data/concepts.gen.ts and data/vectors.gen.ts: what each idea in the library is about.
// run it after adding a set or a shape: pnpm --filter @arture/assets concepts
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { concept, readName } from "../src/concept";
import { SHAPES } from "../src/shapes";
import { DOODLES } from "./doodles";
import { OURS } from "./ours";
import { icons, SETS } from "./sets";

const { AZURE_OPENAI_ENDPOINT: url, AZURE_OPENAI_API_KEY: key } = process.env;
if (!url || !key) throw new Error("AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY are needed");
const DIMS = 1024;
const dir = mkdtempSync(join(tmpdir(), "concepts-"));

// one file out of a published package, so the icon sources never become our dependencies
function published(spec: string, file: string) {
  const opts = { cwd: dir, encoding: "utf8" } as const;
  const tgz = execFileSync("npm", ["pack", spec, "--silent"], opts).trim();
  const out = tgz.replace(".tgz", "");
  mkdirSync(join(dir, out));
  execFileSync("tar", ["-xzf", tgz, "-C", out, `package/${file}`], opts);
  return join(dir, out, "package", file);
}
const json = (spec: string, file: string) =>
  JSON.parse(readFileSync(published(spec, file), "utf8"));

// search words the sets' own designers wrote for each icon. all MIT or ISC
type Tagged = [name: string, tags: string[]];
async function designerTags(): Promise<Tagged[]> {
  const lucide: Record<string, string[]> = json("lucide-static@1.96.0", "tags.json");
  const tabler: Record<string, { category: string; tags: (string | number)[] }> = json(
    "@tabler/icons@3.61.0",
    "icons.json",
  );
  const phosphor: { icons: { name: string; tags: string[] }[] } = await import(
    published("@phosphor-icons/core@2.1.1", "dist/index.mjs")
  );
  const slugs: Record<string, { slug: string }> = json(
    "unicode-emoji-json@0.9.0",
    "data-by-emoji.json",
  );
  const emoji: Record<string, string[]> = json("emojilib@4.0.3", "dist/emoji-en-US.json");
  return [
    ...Object.entries(lucide),
    ...Object.entries(tabler)
      .filter(([, t]) => t.category !== "Brand")
      .map(([n, t]): Tagged => [n, t.tags.map(String)]),
    ...phosphor.icons.map((i): Tagged => [i.name, i.tags]),
    ...Object.entries(emoji).flatMap(([e, tags]): Tagged[] =>
      slugs[e] ? [[slugs[e].slug.replaceAll("_", "-"), tags]] : [],
    ),
    ...Object.entries(DOODLES).map(([n, tags]): Tagged => [n, tags.split(", ")]),
    ...OURS,
  ];
}

const counts = new Map<string, Map<string, number>>();
for (const [name, tags] of await designerTags()) {
  // "calendar-off" is tagged disabled and hidden; that says nothing about calendars
  const { idea, plain } = readName(name);
  if (!plain) continue;
  const seen = counts.get(idea) ?? new Map<string, number>();
  counts.set(idea, seen);
  for (const raw of tags) {
    const tag = raw.toLowerCase().replace(/[_-]/g, " ").trim();
    if (/^[a-z][a-z ]{2,20}$/.test(tag) && tag !== idea) seen.set(tag, (seen.get(tag) ?? 0) + 1);
  }
}

// interface furniture and brands: reachable by name, never the answer to an idea
const CHROME =
  /logo|^brand |^(plus|minus|equals?|divide|multiply|percent|x|check|dots|circle|square)$|^(file|arrows?|layout|align|letter|number|text|math|dashed|dotted|border|git|table|panel|alphabet|rotate|sort|caret|chevrons?|corner|flip|align|column|row|layers?|code|japanese|circled|button|input|box|brackets|sidebar|selection|frame) /;
const ideas = new Set(SETS.flatMap((s) => icons(s).list.map((i) => concept(i.name))));
const rows: [string, string][] = [...ideas].sort().flatMap((idea): [string, string][] => {
  const tags = [...(counts.get(idea) ?? [])].sort((a, b) => b[1] - a[1]).slice(0, 10);
  return tags.length && !CHROME.test(idea) ? [[idea, tags.map(([t]) => t).join(", ")]] : [];
});
const texts = [
  ...rows.map(([idea, tags]) => `${idea}: ${tags}`),
  ...SHAPES.map((s) => `${s.name}: ${s.tags.split(" ").join(", ")}. ${s.use}`),
];

// one sign bit per dimension keeps the order of a full float search at 1/32 the size
const bits = Buffer.alloc((texts.length * DIMS) / 8);
let tokens = 0;
for (let at = 0; at < texts.length; at += 1000) {
  const r = await fetch(`${url.replace(/\/+$/, "")}/openai/v1/embeddings`, {
    method: "POST",
    headers: { "content-type": "application/json", "api-key": key },
    body: JSON.stringify({
      model: "text-embedding-3-large",
      input: texts.slice(at, at + 1000),
      dimensions: DIMS,
    }),
  });
  if (!r.ok) throw new Error(`embeddings ${r.status}`);
  const body = (await r.json()) as {
    data: { embedding: number[] }[];
    usage: { total_tokens: number };
  };
  tokens += body.usage.total_tokens;
  body.data.forEach(({ embedding }, i) => {
    embedding.forEach((v, d) => {
      if (v > 0) bits[((at + i) * DIMS + d) >> 3]! |= 1 << (d & 7);
    });
  });
}

const data = (file: string, code: string) =>
  writeFileSync(
    join(import.meta.dirname, "../data", file),
    `// generated by scripts/concepts.ts\n${code}`,
  );
data(
  "concepts.gen.ts",
  `export const CONCEPTS: [idea: string, tags: string][] = [\n${rows.map((r) => `${JSON.stringify(r)},\n`).join("")}];\n`,
);
data(
  "vectors.gen.ts",
  `// a row per concept, then one per shape\nexport const DIMS = ${DIMS};\nexport const SHAPE_NAMES = ${JSON.stringify(SHAPES.map((s) => s.name))};\nexport const BITS =\n  "${bits.toString("base64")}";\n`,
);
console.log(`${rows.length} ideas, ${SHAPES.length} shapes, ${tokens} tokens embedded`);
