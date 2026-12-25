import { join } from "node:path";
import { test as base, expect, type Page } from "@playwright/test";

// one guest per worker: a fresh anonymous sign-in per test trips the auth rate limit
const test = base.extend<object, { guest: string }>({
  guest: [
    async ({ playwright }, use, info) => {
      const baseURL = info.project.use.baseURL;
      const file = join(info.project.outputDir, `deck-guest-${info.workerIndex}.json`);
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

test.beforeEach(async ({ page, request }) => {
  const { agentHost } = await (await request.get("/api/config")).json();
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/d/e2e-deck-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
});

const box = (page: Page) => page.getByLabel("Message Arture");
const card = (page: Page) => page.getByRole("region", { name: "Deck" });
const rows = (page: Page) => card(page).getByRole("listitem");
const strip = (page: Page) => page.getByRole("button", { name: /^Slide \d+$/ });
const say = async (page: Page, text: string) => {
  await box(page).fill(text);
  await box(page).press("Enter");
};
const outline = async (page: Page, n: string) => {
  await say(page, `A ${n} slide deck about bees`);
  await expect(card(page).getByRole("button", { name: "Make slides" })).toBeEnabled();
};
const make = (page: Page) => card(page).getByRole("button", { name: "Make slides" }).click();
// every step of the slides somebody names waits, or fails, until the test lets go
const at = (body: string | null) => (JSON.parse(body ?? "{}") as { at?: number }).at ?? 0;

test("slides asked for on the dashboard start with their outline", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("button", { name: "Slides", exact: true }).first().click();
  await expect(page.getByLabel("Size")).toHaveCount(0);
  await page.getByLabel("Describe what to make").fill("How bees find their way home");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(card(page).getByRole("button", { name: "Make slides" })).toBeEnabled();
  await expect(page.getByText("Slides: How bees find their way home")).toBeVisible();
});

test("one line becomes an outline, and the outline becomes slides", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await outline(page, "five");
  await expect(rows(page)).toHaveCount(5);
  // nothing is drawn before a yes
  await expect(page.getByText("Empty page.")).toBeVisible();
  await expect(page.getByText("Waiting for you")).toBeVisible();

  const title = (n: number) => card(page).getByLabel(`Title of slide ${n}`);
  await title(2).fill("Bees like roofs");
  await title(2).press("Alt+ArrowDown");
  await expect(title(3)).toHaveValue("Bees like roofs");
  await expect(title(3)).toBeFocused();
  await rows(page).nth(3).hover();
  await card(page).getByRole("button", { name: "Remove slide 4" }).click();
  await expect(rows(page)).toHaveCount(4);
  await card(page).getByRole("button", { name: "Add a slide" }).click();
  await expect(title(4)).toBeFocused();
  await title(4).fill("Honey pays for the hive");
  await card(page).getByRole("button", { name: "Another look" }).click();
  await expect(card(page).getByText("Ink on bone")).toHaveCount(0);

  await make(page);
  await expect(strip(page)).toHaveCount(5);
  await expect(page.getByText(/is ready, and the notes/)).toBeVisible({ timeout: 30_000 });
  await expect(rows(page).nth(2)).toContainText("Bees like roofs");
  await expect(rows(page).nth(3)).toContainText("Honey pays for the hive");
  await expect(strip(page).first()).toHaveAttribute("aria-current", "page");

  // the brief stays with the page, so a slide can go back to its designer after a reload
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.waitForTimeout(800);
  await page.reload();
  await expect(strip(page)).toHaveCount(5);
  await say(page, "Another layout for slide 3");
  await expect(page.getByText("Laid it out anew")).toBeVisible({ timeout: 15_000 });
  // the menus have the same, and leave the words to the person
  await strip(page).nth(1).click();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByPlaceholder("Search actions").fill("Rewrite slide");
  await page.keyboard.press("Enter");
  await expect(box(page)).toHaveValue("Rewrite slide 2: ");
  await box(page).pressSequentially("Hives need water");
  await box(page).press("Enter");
  await expect(page.getByText("Rewrote the slide")).toBeVisible({ timeout: 15_000 });
  // from the slide itself, also while the panel shows something else
  await page.getByRole("button", { name: "Elements", exact: true }).click();
  await expect(box(page)).toBeHidden();
  await strip(page).nth(2).hover();
  await page.getByRole("button", { name: "Slide 3 actions" }).click();
  await page.getByRole("menuitem", { name: "Redo slide" }).click();
  await expect(box(page)).toBeVisible();
  await expect(page.getByText("Redrew the slide")).toBeVisible({ timeout: 15_000 });
  expect(errors).toEqual([]);
});

test("slides are drawn in their order, three at a time", async ({ page }) => {
  const begun: number[] = [];
  let go = () => {};
  const held = new Promise<void>((r) => {
    go = r;
  });
  await page.route(/\/slide(\?|$)/, async (r) => {
    const n = at(r.request().postData());
    if (n && !begun.includes(n)) begun.push(n);
    await held;
    await r.continue();
  });
  await outline(page, "six");
  await make(page);
  await expect(rows(page).getByText("Thinking")).toHaveCount(3);
  await expect.poll(() => begun).toEqual([1, 2, 3]);
  go();
  await expect(page.getByText(/is ready, and the notes/)).toBeVisible({ timeout: 30_000 });
  expect(begun).toHaveLength(6);
});

test("a stop leaves the slides that are there and nothing empty", async ({ page }) => {
  let stuck = true;
  await page.route(/\/slide(\?|$)/, async (r) => {
    while (stuck && at(r.request().postData()) > 1) await new Promise((d) => setTimeout(d, 100));
    await r.continue().catch(() => {});
  });
  await outline(page, "six");
  await make(page);
  await expect(card(page).getByRole("status")).toHaveText("1 of 6 slides ready");
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(card(page).getByRole("status")).toHaveText("1 of 6 slides made");
  await expect(strip(page)).toHaveCount(1);
  stuck = false;
  await card(page).getByRole("button", { name: "Make the rest" }).click();
  await expect(page.getByText(/is ready, and the notes/)).toBeVisible({ timeout: 30_000 });
  await expect(strip(page)).toHaveCount(6);
  // all of it goes with one undo, and can be made again
  await card(page).getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Empty page.")).toBeVisible();
  await expect(card(page).getByRole("status")).toHaveText("0 of 6 slides made");
  await make(page);
  await expect(page.getByText(/is ready, and the notes/)).toBeVisible({ timeout: 30_000 });
  await expect(strip(page)).toHaveCount(6);
  await expect(card(page).getByRole("button", { name: "Undo" })).toBeVisible();
});

test("a slide that fails holds up nobody and can be tried again", async ({ page }) => {
  let broken = true;
  await page.route(/\/slide(\?|$)/, (r) =>
    broken && at(r.request().postData()) === 2 ? r.fulfill({ status: 500 }) : r.continue(),
  );
  await outline(page, "four");
  await make(page);
  const again = card(page).getByRole("button", { name: "Try slide 2 again" });
  await expect(again).toBeVisible({ timeout: 15_000 });
  await expect(card(page).getByRole("status")).toHaveText("3 of 4 slides made");
  broken = false;
  await again.click();
  await expect(page.getByText(/is ready, and the notes/)).toBeVisible({ timeout: 15_000 });
});

test("one hiccup on the way is not worth a word", async ({ page }) => {
  let steps = 0;
  await page.route(/\/slide(\?|$)/, (r) =>
    at(r.request().postData()) === 2 && ++steps === 2 ? r.fulfill({ status: 500 }) : r.continue(),
  );
  await outline(page, "four");
  await make(page);
  await expect(page.getByText(/is ready, and the notes/)).toBeVisible({ timeout: 20_000 });
  expect(steps).toBeGreaterThan(2);
});

test("slides that were on their way when the page closed can still be made", async ({ page }) => {
  await page.route(/\/slide(\?|$)/, (r) =>
    at(r.request().postData()) > 1 ? undefined : r.continue(),
  );
  await outline(page, "four");
  await make(page);
  await expect(card(page).getByRole("status")).toHaveText("1 of 4 slides ready");
  await page.waitForTimeout(800);
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await page.reload();
  await expect(page.getByText("3 slides are not made yet")).toBeVisible();
  await page.getByRole("button", { name: "Make them" }).click();
  await expect(page.getByText("3 slides are not made yet")).toHaveCount(0);
  await expect(strip(page)).toHaveCount(4);
});
