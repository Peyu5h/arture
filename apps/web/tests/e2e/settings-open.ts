import { test as base, type Page } from "@playwright/test";

// the editor as someone who keeps the settings open has it
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => localStorage.setItem("arture:settings", "open"));
    await use(page);
  },
});
export const showLayers = (page: Page) =>
  page.getByLabel("Inspector").getByRole("radio", { name: "Layers" }).click();
export const showSettings = (page: Page) =>
  page.getByLabel("Inspector").getByRole("radio", { name: "Settings" }).click();
