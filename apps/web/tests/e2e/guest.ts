import { join } from "node:path";
import { test as base } from "@playwright/test";

// one guest per worker: a fresh anonymous sign-in per test trips the auth rate limit
export const test = base.extend<object, { guest: string }>({
  guest: [
    async ({ playwright }, use, info) => {
      const baseURL = info.project.use.baseURL;
      const file = join(info.project.outputDir, `guest-${info.workerIndex}.json`);
      const ctx = await playwright.request.newContext({ baseURL });
      await ctx.post("/api/auth/sign-in/anonymous", {
        data: {},
        headers: { origin: baseURL ?? "" },
      });
      await ctx.storageState({ path: file });
      await ctx.dispose();
      await use(file);
    },
    { scope: "worker" },
  ],
  storageState: ({ guest }, use) => use(guest),
});
