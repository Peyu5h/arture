import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseEnv } from "./parse-env.mjs";

// pushes the photo and cloudinary keys from the root .env to the linked vercel project (preview and
// development); values go through stdin and are never printed. `--prod` adds production too.
const KEYS = [
  "UNSPLASH_ACCESS_KEY",
  "NEXT_PUBLIC_UNSPLASH_CLIENT_ID",
  "PEXELS_API_KEY",
  "PIXABAY_API_KEY",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];
const env = parseEnv(readFileSync(".env", "utf8"));
const token = process.env.VERCEL_TOKEN || env.VERCEL_TOKEN;
if (!token) {
  console.error(
    "env:vercel needs VERCEL_TOKEN in the root .env or the shell (create one at vercel.com/account/tokens)",
  );
  process.exit(1);
}
const targets = [
  "preview",
  "development",
  ...(process.argv.includes("--prod") ? ["production"] : []),
];
let failed = 0;
for (const key of KEYS) {
  if (!env[key]) {
    console.log(`env:vercel ${key}: empty in .env, skipped`);
    continue;
  }
  for (const target of targets) {
    const r = spawnSync(
      "npx",
      ["-y", "vercel", "env", "add", key, target, "--force", "--token", token],
      {
        input: env[key],
        stdio: ["pipe", "ignore", "pipe"],
      },
    );
    const ok = r.status === 0;
    if (!ok) failed++;
    console.log(`env:vercel ${key} ${target}: ${ok ? "set" : "failed"}`);
    if (!ok)
      console.error(
        String(r.stderr).replaceAll(token, "***").replaceAll(env[key], "***").slice(-400),
      );
  }
}
process.exit(failed ? 1 : 0);
