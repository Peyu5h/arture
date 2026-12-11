import { expect, test } from "@playwright/test";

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
  await expect(dock.getByText("Read the page")).toBeVisible({ timeout: 15000 });
  await expect(dock.getByText("Applied “Add note”")).toBeVisible();
  await expect(dock.getByText(/I added your request/)).toBeVisible();
  await expect(page.getByText("Empty page.")).toHaveCount(0);

  await dock.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Empty page.")).toBeVisible();
  expect(errors).toEqual([]);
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
