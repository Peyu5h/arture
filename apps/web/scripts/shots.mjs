// screenshots of key routes per theme and mode: node scripts/shots.mjs [baseURL] [themes,comma]
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2).filter((a) => a !== "--");
const base = args[0] ?? process.env.E2E_BASE_URL ?? "http://localhost:3000";
const themes = (args[1] ?? "graphite").split(",");
const routes = { landing: "/", dashboard: "/app", gallery: "/app/_design", "sign-in": "/sign-in" };
const out = "test-results/shots";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM_PATH || undefined,
});
for (const theme of themes)
  for (const mode of ["light", "dark"]) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      colorScheme: mode,
      deviceScaleFactor: 2,
    });
    await page.addInitScript((t) => localStorage.setItem("arture-theme", t), theme);
    for (const [name, path] of Object.entries(routes)) {
      await page.goto(base + path, { waitUntil: "load" });
      await page.waitForTimeout(300);
      await page.screenshot({
        path: `${out}/${name}-${theme}-${mode}.png`,
        fullPage: name !== "gallery",
      });
    }
    await page.close();
  }
await browser.close();
console.log(`wrote ${themes.length * 2 * Object.keys(routes).length} shots to apps/web/${out}`);
