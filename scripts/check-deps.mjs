import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

// plan 5.2: which internal packages each package may import
const allowed = {
  schema: [],
  search: [],
  ui: [],
  engine: ["schema"],
  templates: ["schema", "engine", "assets", "search"],
  assets: ["search"],
  db: ["schema"],
  sync: ["schema", "engine"],
  editor: ["engine", "sync", "ui", "schema"],
  video: ["schema", "engine"],
  photo: ["schema", "engine"],
  "ai-client": [
    "engine",
    "sync",
    "ui",
    "schema",
    "assets",
    "templates",
    "video",
    "search",
    "photo",
  ],
};
const apps = readdirSync("apps");
const errors = [];

function files(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return f === "node_modules" ? [] : files(p);
    return /\.(ts|tsx|mjs|js)$/.test(f) ? [p] : [];
  });
}

for (const pkg of readdirSync("packages")) {
  const ok = allowed[pkg];
  if (!ok) {
    errors.push(`packages/${pkg}: no dependency rule, add it to scripts/check-deps.mjs`);
    continue;
  }
  const manifest = JSON.parse(readFileSync(`packages/${pkg}/package.json`, "utf8"));
  const deps = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies });
  const named = deps.filter((d) => d.startsWith("@arture/")).map((d) => d.slice(8));
  const dirs = ["src", "tests"].map((d) => `packages/${pkg}/${d}`).filter((d) => exists(d));
  const imported = dirs
    .flatMap(files)
    .flatMap((f) =>
      [...readFileSync(f, "utf8").matchAll(/from\s+["']@arture\/([\w-]+)/g)].map((m) => m[1]),
    );
  for (const dep of new Set([...named, ...imported])) {
    if (dep === pkg) continue;
    if (apps.includes(dep)) errors.push(`packages/${pkg} imports app ${dep}`);
    else if (!ok.includes(dep)) errors.push(`packages/${pkg} may not import @arture/${dep}`);
  }
}

function exists(p) {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

if (errors.length) {
  for (const e of errors) console.error(`check-deps: ${e}`);
  process.exit(1);
}
console.log("check-deps: ok");
