import { expect, type Page, test } from "@playwright/test";

const dock = (page: Page) => page.getByRole("region", { name: "Ask Arture" });
const next = (page: Page) => dock(page).getByRole("list", { name: "Next" }).getByRole("button");
const done = (page: Page) =>
  expect(dock(page).getByLabel("Stop")).toHaveCount(0, { timeout: 20_000 });

test("an example is made on the page without the agent, with its changes, and is still there later", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const calls: string[] = [];
  page.on("request", (r) => {
    if (/api\/(config|agent)|agents\//.test(r.url())) calls.push(r.url());
  });
  await page.goto(`/app/d/e2e-show-${Date.now()}`);
  await dock(page).getByRole("button", { name: "Shoe launch" }).click();
  await expect(dock(page).getByLabel("Stop")).toBeVisible();
  await expect(next(page)).toHaveCount(3, { timeout: 25_000 });
  await expect(page.getByLabel("Design title")).toHaveValue("Shoe launch");
  await expect(dock(page).getByText("Saved example")).toBeVisible();

  // each change is offered once, and comes back when it is undone
  const first = (await next(page).first().textContent())!;
  await next(page).first().click();
  await done(page);
  await expect(next(page).filter({ hasText: first })).toHaveCount(0);
  await dock(page).getByRole("button", { name: "Undo", exact: true }).click();
  await expect(next(page).filter({ hasText: first })).toHaveCount(1);
  await next(page).filter({ hasText: first }).click();
  await done(page);
  await expect(next(page).filter({ hasText: first })).toHaveCount(0);

  await page.reload();
  await expect(dock(page).getByText("Saved example").first()).toBeVisible();
  await expect(next(page).first()).toBeVisible();
  expect(calls).toEqual([]);
});

test("stopping an example leaves what is there, and undo takes it away", async ({ page }) => {
  await page.goto(`/app/d/e2e-show-stop-${Date.now()}`);
  await dock(page).getByRole("button", { name: "Shoe launch" }).click();
  await page.waitForTimeout(2500);
  await dock(page).getByLabel("Stop").click();
  await done(page);
  await expect(next(page)).toHaveCount(0);
  await dock(page).getByRole("button", { name: "Undo", exact: true }).click();
  await expect(page.getByText("Empty page.")).toBeVisible();
});
