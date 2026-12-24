import { existsSync, writeFileSync } from "node:fs";
import { readEnv } from "./parse-env.mjs";

// copies keys from the root .env and .env.local into gitignored per-app files; never prints values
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
    "AZURE_OPENAI_ENDPOINT",
    "AZURE_OPENAI_API_KEY",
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

const env = readEnv();
for (const [file, keys] of Object.entries(targets)) {
  const dir = file.split("/").slice(0, 2).join("/");
  if (!existsSync(dir)) continue;
  const names = Object.keys(env).filter((k) =>
    keys.some((p) => (typeof p === "string" ? p === k : p.test(k))),
  );
  writeFileSync(file, `${names.map((k) => `${k}=${JSON.stringify(env[k])}`).join("\n")}\n`);
  console.log(`env:sync ${file}: ${names.length} keys`);
}
