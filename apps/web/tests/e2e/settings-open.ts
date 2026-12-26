import { test as base } from "@playwright/test";

// the editor as someone who keeps all of the settings open has it
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      localStorage.setItem("arture:settings", "open");
      localStorage.setItem("arture:more", "open");
    });
    await use(page);
  },
});
