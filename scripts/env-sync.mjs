import { existsSync, readFileSync, writeFileSync } from "node:fs";

// copies keys from the committed root .env into gitignored per-app files; never prints values
const targets = {
  "apps/web/.env.local": [
    "BETTER_AUTH_SECRET",
    "BETTER_AUTH_URL",
    "DATABASE_URL",
    "PGLITE_DIR",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "GITHUB_CLIENT_ID",
    "GITHUB_CLIENT_SECRET",
    "WS_TICKET_SECRET",
    "BYOK_ENCRYPTION_KEY",
    "APP_URL",
    "SYNC_URL",
    "AGENT_URL",
    "UNSPLASH_ACCESS_KEY",
    "PEXELS_API_KEY",
    "PIXABAY_API_KEY",
    "NEXT_PUBLIC_UNSPLASH_CLIENT_ID",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
    "RESEND_API_KEY",
  ],
  "apps/sync/.dev.vars": ["WS_TICKET_SECRET", "APP_URL"],
  "apps/agent/.dev.vars": [
    "WS_TICKET_SECRET",
    "BYOK_ENCRYPTION_KEY",
    "APP_URL",
    "AI_LIVE_DAILY_CAP_USD",
    /^AI_ROLE_/,
    /^GEMINI_API_KEY/,
    "GROQ_API_KEY",
    "OPENROUTER_API_KEY",
    "AI_GATEWAY_API_KEY",
    "CLOUDFLARE_ACCOUNT_ID",
    "CF_AI_GATEWAY_ID",
    /^AZURE_OPENAI_/,
  ],
};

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

const env = parseEnv(readFileSync(".env", "utf8"));
for (const [file, keys] of Object.entries(targets)) {
  const dir = file.split("/").slice(0, 2).join("/");
  if (!existsSync(dir)) continue;
  const names = Object.keys(env).filter((k) =>
    keys.some((p) => (typeof p === "string" ? p === k : p.test(k))),
  );
  writeFileSync(file, `${names.map((k) => `${k}=${JSON.stringify(env[k])}`).join("\n")}\n`);
  console.log(`env:sync ${file}: ${names.length} keys`);
}
