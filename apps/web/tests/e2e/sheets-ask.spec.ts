import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

// one guest per worker: a fresh anonymous sign-in per test trips the auth rate limit
const test = base.extend<object, { guest: string }>({
  guest: [
    async ({ playwright }, use, info) => {
      const baseURL = info.project.use.baseURL;
      const file = join(info.project.outputDir, `guest-sheet-${info.workerIndex}.json`);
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
test.use({ viewport: { width: 1280, height: 760 } });

const field = (page: Page) => page.getByRole("textbox", { name: /^Cell [A-Z]/ });
const dock = (page: Page) => page.getByRole("complementary", { name: "Ask Arture" });
async function shows(page: Page, ref: string, text: string) {
  const box = page.getByRole("textbox", { name: "Cell or area" });
  await box.fill(ref);
  await box.press("Enter");
  await expect(field(page)).toHaveAccessibleName(`Cell ${ref}, ${text}`);
}
async function open(page: Page) {
  const { agentHost } = await (await page.request.get("/api/config")).json();
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/x/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await expect(field(page)).toBeFocused();
}
async function ask(page: Page, text: string, answers: number) {
  const message = dock(page).getByLabel("Message Arture");
  await message.fill(text);
  await message.press("Enter");
  await expect(dock(page).getByText(/offline model/)).toHaveCount(answers, { timeout: 20_000 });
}

test("makes a table, sorts it, adds it up and draws it, each one step back", async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  // nothing of the agent is loaded for somebody who only looks
  await expect(dock(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Ask Arture" }).click();
  await expect(dock(page).getByRole("button", { name: /Budget for a trip/ })).toBeVisible();
  await ask(page, "What I spend in a month", 1);
  await shows(page, "B2", "$900");
  await ask(page, "Add a total", 2);
  // it knows what its formula came to
  await expect(dock(page).getByText("B5 $1,360")).toBeVisible();
  await ask(page, "Sort it", 3);
  await shows(page, "A4", "Travel");
  await ask(page, "A chart of it", 4);
  await expect(page.getByRole("img", { name: /Costs/ })).toBeVisible();

  // everything after a request goes with it
  await dock(page).getByRole("button", { name: "Rewind" }).nth(1).click();
  await expect(page.getByRole("img", { name: /Costs/ })).toHaveCount(0);
  await shows(page, "A5", "empty");
  await shows(page, "B2", "$900");
  await expect(dock(page).getByText("Undone")).toHaveCount(3);
  await dock(page).getByLabel("Message Arture").fill("undo");
  await dock(page).getByLabel("Message Arture").press("Enter");
  await shows(page, "B2", "empty");
  expect(errors).toEqual([]);
});

test("marks cells, and adds them up on a sheet of their own", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Ask Arture" }).click();
  await ask(page, "What I spend in a month", 1);
  await ask(page, "Highlight what costs much", 2);
  await page.getByRole("button", { name: "Highlight", exact: true }).click();
  await expect(page.getByRole("button", { name: /Is more than 300/ })).toBeVisible();
  await page.getByRole("button", { name: "Ask Arture" }).click();
  await ask(page, "A summary of it", 3);
  await expect(page.getByRole("tab", { name: "Item summary" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await shows(page, "B3", "$900");
});

test("asks first when it has to, and the talk is there after a reload", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const message = dock(page).getByLabel("Message Arture");
  await message.fill("Could you make me a table?");
  await message.press("Enter");
  await dock(page).getByRole("button", { name: "Costs" }).click();
  await expect(dock(page).getByText(/offline model/)).toBeVisible({ timeout: 20_000 });
  await shows(page, "B2", "$900");
  await page.waitForTimeout(500);
  await page.reload();
  await expect(dock(page).getByText(/offline model/)).toBeVisible({ timeout: 20_000 });
  await shows(page, "B2", "$900");
});

test("says so when the agent here does not know sheets", async ({ page }) => {
  await page.route("**/health", (r) =>
    r.fulfill({ json: { ok: true }, headers: { "access-control-allow-origin": "*" } }),
  );
  await open(page);
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const message = dock(page).getByLabel("Message Arture");
  await message.fill("A budget");
  await message.press("Enter");
  await expect(dock(page).getByText("Arture cannot work on a sheet here yet")).toBeVisible();
  await expect(dock(page).getByText("Thinking")).toHaveCount(0);
});

for (const scheme of ["light", "dark"] as const)
  test(`the panel has no serious accessibility failures in ${scheme}`, async ({ page }) => {
    await page.addInitScript((mode) => localStorage.setItem("theme", mode), scheme);
    await open(page);
    await page.getByRole("button", { name: "Ask Arture" }).click();
    await ask(page, "What I spend", 1);
    // the next steps fade in, and pale words on their way in are no failure
    await expect
      .poll(() => page.evaluate(() => document.getAnimations().length), { timeout: 5000 })
      .toBe(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => v.id)).toEqual([]);
  });

test("presses the sheet's own buttons, on the cells it names", async ({ page }) => {
  await open(page);
  await page.keyboard.type("2");
  await page.keyboard.press("Enter");
  await page.keyboard.type("3");
  await page.keyboard.press("Enter");
  await page
    .getByRole("button", { name: /^Ask Arture/ })
    .first()
    .click();
  await ask(page, "do sum on A1:A2", 1);
  await shows(page, "A3", "5");
});
