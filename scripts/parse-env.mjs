import { existsSync, readFileSync } from "node:fs";

// root .env (tracked) with the gitignored .env.local on top, for keys that stay off git
export function readEnv() {
  const local = existsSync(".env.local") ? parseEnv(readFileSync(".env.local", "utf8")) : {};
  return { ...parseEnv(readFileSync(".env", "utf8")), ...local };
}

export function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if (/^(["']).*\1$/.test(v)) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, "");
    if (v) out[m[1]] = v;
  }
  return out;
}
