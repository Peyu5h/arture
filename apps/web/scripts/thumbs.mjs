// pre-rendered template thumbnails, so pages that list templates never draw them in the browser
// node scripts/thumbs.mjs [baseURL]; needs the app running (not production)
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = process.argv.slice(2).find((a) => a !== "--") ?? "http://localhost:3000";
const out = "public/thumbs";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM_PATH || undefined,
});
const page = await browser.newPage();
await page.goto(`${base}/app/_design/thumbs`);
await Promise.race([
  page.locator("[data-thumbs-done]").waitFor({ timeout: 600_000 }),
  page
    .locator("[data-thumb-error]")
    .waitFor({ timeout: 600_000 })
    .then(async () => {
      throw new Error(await page.locator("[data-thumb-error]").textContent());
    }),
]);
const drawn = await page
  .locator("img[data-slug]")
  .evaluateAll((els) =>
    els.map((e) => ({ slug: e.dataset.slug, hash: e.dataset.hash, src: e.getAttribute("src") })),
  );
const videos = await page
  .locator("img[data-video]")
  .evaluateAll((els) => els.map((e) => ({ slug: e.dataset.video, src: e.getAttribute("src") })));
await browser.close();

const bytes = (src) => Buffer.from(src.split(",")[1], "base64");
for (const { slug, src } of videos) writeFileSync(`public/assets/videos/${slug}.webp`, bytes(src));

const manifest = {};
for (const { slug, hash, src } of drawn) {
  if (!src.startsWith("data:image/webp")) throw new Error(`${slug} did not encode as webp`);
  writeFileSync(`${out}/${slug}.webp`, bytes(src));
  manifest[slug] = hash;
}
for (const f of readdirSync(out)) if (!manifest[f.replace(/\.webp$/, "")]) rmSync(`${out}/${f}`);
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync("src/components/thumbs.json", `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`thumbs: ${drawn.length} written`);
