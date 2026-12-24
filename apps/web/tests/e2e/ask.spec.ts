import { join } from "node:path";
import { test as base, expect } from "@playwright/test";

// one guest per worker: a fresh anonymous sign-in per test trips the auth rate limit
const test = base.extend<object, { guest: string }>({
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

test("ask arture edits the design through the agent, one undo step", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  await page.goto(`/app/d/e2e-ask-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const dock = page.getByRole("region", { name: "Ask Arture" });

  if (!agentHost) {
    // servers without an agent say so instead of failing silently
    await expect(dock.getByText("Ask Arture is not connected on this server")).toBeVisible();
    expect(errors).toEqual([]);
    return;
  }

  await dock.getByLabel("Message Arture").fill("Spring open day");
  await dock.getByLabel("Message Arture").press("Enter");
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });
  await expect(dock.getByRole("region", { name: "Plan" })).toContainText("2/2");
  await expect(page.getByText("Empty page.")).toHaveCount(0);

  // finished steps fold into work logs that open to show each call
  const logs = dock.getByRole("button", { name: /^\d+ steps?/ });
  await expect(logs).toHaveCount(2);
  await logs.first().click();
  await expect(dock.getByText("Thought it through")).toBeVisible();
  await expect(dock.getByRole("button", { name: /^Read the page/ })).toBeVisible();
  await logs.last().click();
  const edit = dock.getByRole("button", { name: /Edited/ });
  await edit.click();
  await expect(dock.locator("pre").filter({ hasText: '"label": "Add note"' })).toBeVisible();
  await expect(dock.getByText("Looked at the page")).toBeVisible();

  // hovering a step outlines the layers it touched on the canvas
  const outlines = page.getByTestId("agent-outlines").locator("div");
  await edit.hover();
  await expect(outlines).toHaveCount(2);
  await dock.getByLabel("Message Arture").hover();
  await expect(outlines).toHaveCount(0);

  await dock.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Empty page.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the agent asks with options and carries the pick into the design", async ({
  page,
  request,
}) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/d/e2e-ask-q-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await dock.getByLabel("Message Arture").fill("Holi party?");
  await dock.getByLabel("Message Arture").press("Enter");
  const card = dock.getByRole("region", { name: "2 quick questions" });
  await expect(card.getByText("Suggested")).toBeVisible({ timeout: 15000 });
  await expect(dock.getByText("Waiting for you")).toBeVisible();
  // one question at a time; a pick-one answer moves straight on
  await expect(card.getByText("Question 1 of 2")).toBeVisible();
  await card.getByRole("button", { name: /^\d?\s*Calm/ }).click();
  await expect(card.getByText("Question 2 of 2")).toBeVisible();
  const sendAnswers = card.getByRole("button", { name: "Send" });
  await expect(sendAnswers).toBeDisabled();
  await card.getByRole("button", { name: "Tomorrow" }).click();
  await sendAnswers.click();
  await expect(dock.getByText(/I added your request/)).toBeVisible();
  await expect(dock.getByRole("region", { name: "Plan" })).toContainText("2/2");
  // the card turns into a summary of the answers
  const summary = dock.getByRole("region", { name: "2 quick questions" });
  await expect(summary).toContainText("Calm");
  await expect(summary.getByRole("button")).toHaveCount(0);
});

test("an unreachable agent leaves the editor working", async ({ page, request }) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(`**://${agentHost}/**`, (r) => r.abort());
  await page.goto(`/app/d/e2e-ask-down-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Ask Arture" }).click();
  await expect(page.getByText("Cannot reach the agent")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Empty page.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Export", exact: true })).toBeEnabled();
  expect(errors).toEqual([]);
});

test("plain commands run in the chat without the agent", async ({ page, request }) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/d/e2e-ask-l0-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  const box = dock.getByLabel("Message Arture");
  await box.fill("delete it");
  await box.press("Enter");
  await expect(dock.getByText("Select a layer first.")).toBeVisible();

  await box.fill("Diwali sale");
  await box.press("Enter");
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });
  await box.fill("Delete this, please.");
  await box.press("Enter");
  await expect(dock.getByText("Delete", { exact: true })).toBeVisible();
  await expect(page.getByText("Empty page.")).toBeVisible();
  await dock.getByRole("button", { name: "Undo" }).last().click();
  await expect(page.getByText("Empty page.")).toHaveCount(0);
  await expect(dock.getByText("Undone")).toBeVisible();
  await expect(dock.getByText(/I added your request/)).toHaveCount(1);
});

test("deletes wait for approval with before and after previews", async ({ page, request }) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/d/e2e-ask-approve-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  const box = dock.getByLabel("Message Arture");
  await box.fill("Diwali sale");
  await box.press("Enter");
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });

  await expect(dock.getByRole("button", { name: "Send" })).toBeAttached();
  await box.fill("clear the page");
  await box.press("Enter");
  const card = dock.getByRole("region", { name: "Approve “Clear the page”?" });
  await expect(card.getByText("Delete 2 layers: Note, Rule")).toBeVisible({ timeout: 15000 });
  await expect(card.getByLabel("After preview")).toBeVisible();
  await card.getByRole("button", { name: "Keep as is" }).click();
  await expect(dock.getByText("I kept the page as it was.")).toBeVisible();
  await expect(page.getByText("Empty page.")).toHaveCount(0);

  await expect(dock.getByText("Ready")).toBeVisible();
  await box.fill("clear the page");
  await box.press("Enter");
  await dock
    .getByRole("region", { name: "Approve “Clear the page”?" })
    .getByRole("button", { name: "Approve" })
    .click({ timeout: 15000 });
  await expect(dock.getByText("I cleared the page.")).toBeVisible();
  await expect(page.getByText("Empty page.")).toBeVisible();
});

test("restore to before a message undoes everything after it", async ({ page }) => {
  await page.goto(`/app/d/e2e-ask-restore-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await dock.getByLabel("Message Arture").fill("Spring open day");
  await dock.getByLabel("Message Arture").press("Enter");
  await expect(dock.getByText(/I added your request/)).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("Empty page.")).toHaveCount(0);

  await dock.getByText("Spring open day").hover();
  await dock.getByRole("button", { name: "Restore to before this" }).click();
  await expect(page.getByText("Empty page.")).toBeVisible();
  await expect(dock.getByRole("button", { name: "Restore to before this" })).toHaveCount(0);
});

test("try other styles previews four looks and applies one as a single undo step", async ({
  page,
}) => {
  await page.goto("/app?template=night-shift");
  await page.waitForURL(/\/app\/d\//);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Ask Arture" }).click();
  await page.getByRole("button", { name: "Try other styles" }).click();
  const styles = page.getByRole("region", { name: "Try other styles" });
  const options = styles.getByRole("button", { name: /^Use / });
  await expect(options).toHaveCount(4);
  const first = await options.first().getAttribute("aria-label");
  await styles.getByRole("button", { name: "More styles" }).click();
  await expect(options.first()).not.toHaveAttribute("aria-label", first ?? "");
  const undo = page.getByRole("banner").getByRole("button", { name: "Undo" });
  await expect(undo).toBeDisabled();
  await options.nth(2).click();
  await expect(styles).toHaveCount(0);
  await expect(undo).toBeEnabled();
});

test("asking for options on an empty page drafts three and applies the pick", async ({ page }) => {
  await page.goto(`/app/d/e2e-drafts-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await dock.getByLabel("Message Arture").fill("Three options for a jazz night poster");
  await dock.getByLabel("Message Arture").press("Enter");
  const drafts = dock.getByRole("region", { name: "Three drafts" });
  const picks = drafts.getByRole("button", { name: /^Use the .* draft$/ });
  // three designers at once, each on a page of its own; yours stays empty until you pick
  await expect(picks).toHaveCount(3);
  await expect(drafts.getByText("Use this")).toHaveCount(3, { timeout: 20000 });
  await expect(page.getByText("Empty page.")).toBeVisible();
  await picks.first().click();
  await expect(drafts).toHaveCount(0);
  await expect(page.getByText("Empty page.")).toHaveCount(0);
  await page.getByRole("banner").getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Empty page.")).toBeVisible();
});

// an open dock waiting for a prompt should not spend every frame on its mascot
test("an idle dock settles instead of animating forever", async ({ page }) => {
  await page.goto(`/app/d/e2e-idle-${Date.now()}`);
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await expect(dock).toBeVisible();
  await page.waitForTimeout(11_000);
  const writes = await dock.evaluate(async (el) => {
    let n = 0;
    const mo = new MutationObserver((ms) => {
      n += ms.length;
    });
    mo.observe(el, { subtree: true, attributes: true });
    await new Promise((r) => setTimeout(r, 3000));
    mo.disconnect();
    return n;
  });
  // a blink or two is fine; a bob is one write per frame
  expect(writes).toBeLessThan(60);
});
