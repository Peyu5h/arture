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
  await expect(dock.getByRole("region", { name: "Plan" })).toContainText("Add your words");
  await expect(dock.getByText("Applied “Add note”")).toBeVisible();
  await expect(dock.getByText(/I added your request/)).toBeVisible();
  await expect(page.getByText("Empty page.")).toHaveCount(0);

  // hovering a step outlines the layers it touched on the canvas
  const outlines = page.getByTestId("agent-outlines").locator("div");
  await dock.getByText("Applied “Add note”").hover();
  await expect(outlines).toHaveCount(1);
  await dock.getByText(/I added your request/).hover();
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
  const card = dock.getByRole("region", { name: "Which tone?" });
  await expect(card.getByText("Recommended")).toBeVisible({ timeout: 15000 });
  await card.getByRole("button", { name: "Calm" }).click();
  await expect(card.getByRole("button", { name: "Calm" })).toHaveAttribute("aria-pressed", "true");
  await expect(dock.getByText("Applied “Add note”")).toBeVisible();
  await expect(dock.getByRole("region", { name: "Plan" })).toContainText("2/2");
  await expect(card.getByRole("button", { name: "Bold" })).toBeDisabled();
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

  await box.fill("clear the page");
  await box.press("Enter");
  const card = dock.getByRole("region", { name: "Approve “Clear the page”?" });
  await expect(card.getByText("Delete 1 layer: Note")).toBeVisible({ timeout: 15000 });
  await expect(card.getByLabel("After preview")).toBeVisible();
  await card.getByRole("button", { name: "Keep as is" }).click();
  await expect(dock.getByText("Kept as is, skipped “Clear the page”")).toBeVisible();
  await expect(dock.getByText("I kept the page as it was.")).toBeVisible();
  await expect(page.getByText("Empty page.")).toHaveCount(0);

  await box.fill("clear the page");
  await box.press("Enter");
  await dock
    .getByRole("region", { name: "Approve “Clear the page”?" })
    .getByRole("button", { name: "Approve" })
    .click({ timeout: 15000 });
  await expect(dock.getByText("I cleared the page.")).toBeVisible();
  await expect(page.getByText("Empty page.")).toBeVisible();
});
