import { chromium, type FullConfig } from "@playwright/test";

// protected previews: trade a vercel share token for the auth cookie once
export default async function setup(config: FullConfig) {
  const token = process.env.E2E_VERCEL_SHARE;
  const base = process.env.E2E_BASE_URL;
  if (!token || !base) return;
  const browser = await chromium.launch(config.projects[0]?.use.launchOptions);
  const page = await browser.newPage();
  await page.goto(`${base}/?_vercel_share=${token}`);
  await page.context().storageState({ path: "test-results/preview-auth.json" });
  await browser.close();
}
