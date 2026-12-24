import { expect, test } from "@playwright/test";

test("draw a rectangle, edit it, undo, and keep it after reload", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`/app/d/e2e-${Date.now()}`);
  const canvas = page.getByLabel("Design canvas");
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await expect(page.getByText("Empty page.")).toBeVisible();

  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.keyboard.press("r");
  await page.mouse.move(cx - 60, cy - 40);
  await page.mouse.down();
  await page.mouse.move(cx + 60, cy + 40, { steps: 4 });
  await page.mouse.up();

  const inspector = page.getByLabel("Inspector");
  await expect(inspector.getByRole("heading", { name: "Rect" })).toBeVisible();
  const w = inspector.getByLabel("W", { exact: true });
  await w.fill("300");
  await w.press("Enter");
  await expect(w).toHaveValue("300");

  await canvas.focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(w).not.toHaveValue("300");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(w).toHaveValue("300");

  await page.reload();
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await expect(page.getByText("Empty page.")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("insert panel searches and adds an icon", async ({ page }) => {
  await page.goto(`/app/d/e2e-insert-${Date.now()}`);
  await page.getByRole("button", { name: "Icons", exact: true }).click();
  await page.getByLabel("Search icons").fill("coffee");
  await page
    .getByRole("button", { name: /^Add coffee/ })
    .first()
    .click();
  await expect(
    page
      .getByRole("complementary", { name: "Inspector" })
      .getByRole("heading", { name: /^Coffee/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Stickers", exact: true }).click();
  await page.getByLabel("Search stickers").fill("party");
  await expect(page.getByRole("button", { name: "Add balloon", exact: true })).toBeVisible();
});

test("slide decks keep the pages strip: add, duplicate, switch, delete", async ({ page }) => {
  await page.goto("/app");
  await page
    .getByRole("region", { name: "Start a design" })
    .getByRole("button", { name: /Presentation/ })
    .click();
  await page.waitForURL(/\/app\/d\//);
  const pages = page.getByRole("navigation", { name: "Pages" });
  await expect(pages.getByRole("button", { name: "Page 1", exact: true })).toBeVisible();
  await pages.getByRole("button", { name: "Add page" }).click();
  await expect(pages.getByRole("button", { name: "Page 2", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByText("Empty page.")).toBeVisible();
  await pages.getByRole("button", { name: "Page 1", exact: true }).click();
  await page.getByLabel("Design canvas").focus();
  await page.keyboard.press("r");
  const box = (await page.getByLabel("Design canvas").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2 - 40, box.y + box.height / 2 - 40);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 40, { steps: 3 });
  await page.mouse.up();
  await pages.getByRole("button", { name: "Page 1", exact: true }).hover();
  await pages.getByRole("button", { name: "Page 1 actions" }).click();
  await page.getByRole("menuitem", { name: "Duplicate page" }).click();
  await expect(pages.getByRole("button", { name: /^Page \d$/ })).toHaveCount(3);
  await expect(page.getByLabel("Layers").getByText("rect")).toBeVisible();
  await pages.getByRole("button", { name: "Page 2", exact: true }).hover();
  await pages.getByRole("button", { name: "Page 2 actions" }).click();
  await page.getByRole("menuitem", { name: "Delete page" }).click();
  await expect(pages.getByRole("button", { name: /^Page \d$/ })).toHaveCount(2);
});

test("context menu groups, palette aligns, selection bar fits a phone", async ({ page }) => {
  await page.goto(`/app/d/e2e-cmd-${Date.now()}`);
  const canvas = page.getByLabel("Design canvas");
  await expect(page.getByText("Empty page.")).toBeVisible();
  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  for (const dx of [-120, 40]) {
    await canvas.focus();
    await page.keyboard.press("r");
    await page.mouse.move(cx + dx, cy - 30);
    await page.mouse.down();
    await page.mouse.move(cx + dx + 60, cy + 30, { steps: 3 });
    await page.mouse.up();
  }
  await canvas.focus();
  await page.keyboard.press("ControlOrMeta+a");
  await canvas.click({ button: "right", position: { x: box.width / 2 + 70, y: box.height / 2 } });
  await page.getByRole("menuitem", { name: "Group" }).click();
  await expect(page.getByLabel("Inspector").getByRole("heading", { name: "Group" })).toBeVisible();

  await page.keyboard.press("ControlOrMeta+k");
  await page.getByPlaceholder("Search actions").fill("align left");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Inspector").getByLabel("X", { exact: true })).toHaveValue("0");

  await page.setViewportSize({ width: 375, height: 740 });
  const bar = page.getByRole("toolbar", { name: "Selection" });
  await expect(bar).toBeVisible();
  const b = (await bar.boundingBox())!;
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(375);
});

test("text edits in place with mixed styles and undoes in one step", async ({ page }) => {
  await page.goto(`/app/d/e2e-text-${Date.now()}`);
  const canvas = page.getByLabel("Design canvas");
  await expect(page.getByText("Empty page.")).toBeVisible();
  const box = (await canvas.boundingBox())!;
  await canvas.focus();
  await page.keyboard.press("t");
  await page.mouse.click(box.x + box.width / 2 - 100, box.y + box.height / 2);
  const editor = page.getByLabel("Edit text");
  await expect(editor).toBeFocused();
  await page.keyboard.type("Hello world");
  const bold = page.getByRole("button", { name: "Bold" });
  const before = await bold.getAttribute("aria-pressed");
  const flipped = before === "true" ? "false" : "true";
  for (let i = 0; i < 5; i++) await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.press("ControlOrMeta+b");
  await expect(bold).toHaveAttribute("aria-pressed", flipped);
  // only "world" changed: the caret at the start reads the old weight
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ArrowLeft");
  await expect(bold).toHaveAttribute("aria-pressed", before!);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ArrowRight");
  await expect(bold).toHaveAttribute("aria-pressed", flipped);
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(page.getByLabel("Text content")).toHaveValue("Hello world");

  // the whole session is one undo step back to the starting text
  await canvas.focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.getByLabel("Text content")).toHaveValue("Add a heading");

  // emptying a text layer removes it
  await page.keyboard.press("Enter");
  await expect(editor).toBeFocused();
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Empty page.")).toBeVisible();
});

test("design check flags a layer moved off the page", async ({ page }) => {
  await page.goto("/app?template=wedding-invite");
  const check = page.getByRole("region", { name: "Design check" });
  await expect(check.getByText("No issues found.")).toBeVisible();
  await page.getByLabel("Layers").getByText("Couple", { exact: true }).click();
  const x = page.getByLabel("Inspector").getByLabel("X", { exact: true });
  await x.fill("2000");
  await x.press("Enter");
  await expect(check.getByRole("button", { name: /Couple/ }).first()).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(check.getByText("No issues found.")).toBeVisible();
});

test("a palette recolours the page as one undo step", async ({ page }) => {
  await page.goto("/app?template=quote-card");
  const bg = page.getByLabel("Inspector").getByLabel("Background", { exact: true });
  const before = await bg.inputValue();
  await page.getByRole("button", { name: "Colours: Night navy" }).click();
  await expect(bg).toHaveValue("#14213d");
  await expect(page.getByRole("region", { name: "Design check" })).not.toContainText("contrast");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(bg).toHaveValue(before);
});

test("a brand kit is kept and applied as one undo step", async ({ page }) => {
  await page.goto("/app?template=architect-card");
  const inspector = page.getByLabel("Inspector");
  const bg = inspector.getByLabel("Background", { exact: true });
  const before = await bg.inputValue();
  await inspector.getByLabel("Brand colour 1", { exact: true }).fill("#0f172a");
  await inspector.getByRole("button", { name: "Add brand colour" }).click();
  await inspector.getByLabel("Brand colour 3", { exact: true }).fill("#38bdf8");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("arture-brand")))
    .toContain("#38bdf8");
  await page.reload();
  await expect(inspector.getByLabel("Brand colour 3", { exact: true })).toHaveValue("#38bdf8");
  await inspector.getByRole("button", { name: "Apply brand" }).click();
  await expect(bg).toHaveValue("#0f172a");
  await expect(page.getByRole("region", { name: "Design check" })).not.toContainText("contrast");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(bg).toHaveValue(before);
});

test("font pairings follow the page's scripts and shrink text that no longer fits", async ({
  page,
}) => {
  await page.goto("/app?template=blood-donation-camp");
  const inspector = page.getByLabel("Inspector");
  await inspector.getByRole("button", { name: "Font pairings" }).click();
  await expect(page.getByRole("button", { name: "Fonts: Devanagari classic" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Fonts: Tamil classic" })).toHaveCount(0);
  await page.getByRole("button", { name: "Fonts: Loud poster" }).click();
  await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled();
  await expect(page.getByRole("region", { name: "Design check" })).not.toContainText("fit");
  await inspector.getByRole("button", { name: "Font pairings" }).click();
  await page.getByRole("button", { name: "Fonts: Devanagari classic" }).click();
  await expect(page.getByRole("region", { name: "Design check" })).not.toContainText("fit");
});

test("the pointer shows what it will do and the page stays in view", async ({ page }) => {
  await page.goto(`/app/d/e2e-cursor-${Date.now()}`);
  const canvas = page.getByLabel("Design canvas");
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const cursor = () => canvas.evaluate((c) => (c as HTMLElement).style.cursor);

  await page.getByRole("button", { name: "Rectangle" }).click();
  await expect.poll(cursor).toBe("crosshair");
  await page.mouse.move(cx - 60, cy - 60);
  await page.mouse.down();
  await page.mouse.move(cx + 60, cy + 60, { steps: 4 });
  await page.mouse.up();

  await page.mouse.move(cx, cy);
  await expect.poll(cursor).toBe("move");
  await page.mouse.move(cx - 60, cy - 60);
  await expect.poll(cursor).toBe("nwse-resize");
  await page.mouse.move(cx + 60, cy - 60);
  await expect.poll(cursor).toBe("nesw-resize");

  // a huge scroll cannot push the page off screen: the selection bar stays over the canvas
  await page.mouse.move(cx, cy);
  for (let i = 0; i < 5; i++) await page.mouse.wheel(4000, 9000);
  const bar = (await page.getByRole("toolbar", { name: "Selection" }).boundingBox())!;
  expect(bar.y).toBeGreaterThan(box.y - bar.height);
  expect(bar.y).toBeLessThan(box.y + box.height);
});

test("designs stack their pages with a page bar and an add page tile", async ({ page }) => {
  await page.goto(`/app/d/e2e-stack-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const canvas = page.getByLabel("Design canvas");
  const box = (await canvas.boundingBox())!;
  const bar = page.getByRole("toolbar", { name: /^Page \d$/ });
  await expect(page.getByRole("navigation", { name: "Pages" })).toHaveCount(0);
  await expect(bar).toHaveAttribute("aria-label", "Page 1");
  await expect(bar.getByRole("button", { name: "Delete page" })).toBeDisabled();
  // the empty hint stays above the page, clear of the add page button below it
  const hint = (await page.getByText("Empty page.").boundingBox())!;
  expect(hint.y + hint.height).toBeLessThanOrEqual((await bar.boundingBox())!.y);

  // the add page button sits under the last page and scrolls with it
  const add = page.getByRole("button", { name: "Add page", exact: true });
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 4000);
  const at = (await add.boundingBox())!;
  expect(at.y).toBeGreaterThan((await bar.boundingBox())!.y);
  await add.click();
  await expect(bar).toHaveAttribute("aria-label", "Page 2");
  await expect(page.getByText("Empty page.")).toBeVisible();

  // scrolling back up hands editing to the page that fills the screen
  await page.mouse.wheel(0, -4000);
  await expect(bar).toHaveAttribute("aria-label", "Page 1");
  await bar.getByRole("button", { name: "Duplicate page" }).click();
  await expect(bar).toHaveAttribute("aria-label", "Page 2");
  await bar.getByRole("button", { name: "Delete page" }).click();
  await expect(bar).toHaveAttribute("aria-label", /^Page [12]$/);
  await expect(page.getByText("Page 3")).toHaveCount(0);
});

test("a new visitor opens Ask Arture without a failed request", async ({ page }) => {
  const denied: string[] = [];
  page.on("response", (r) => {
    if (r.status() === 401) denied.push(r.url());
  });
  await page.goto(`/app/d/e2e-guest-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Ask Arture" }).click();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await expect(dock.getByLabel("Message Arture")).toBeEnabled();
  await page.waitForTimeout(1500);
  expect(denied).toEqual([]);
});

test("page actions never sit on the toolbar or the selection bar on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto("/app?template=open-studio");
  await page.waitForURL(/\/app\/d\//);
  const canvas = page.getByLabel("Design canvas");
  const bar = page.getByRole("toolbar", { name: "Page 1" });
  await expect(bar).toBeVisible();

  // a layer near the top of the page: its bar must not cover the page actions
  const b = (await bar.boundingBox())!;
  const c = (await canvas.boundingBox())!;
  await page.mouse.click(c.x + c.width * 0.3, b.y + b.height + 42);
  const sel = page.getByRole("toolbar", { name: "Selection" });
  await expect(sel).toHaveAttribute("data-hidden", "false");
  const s = (await sel.boundingBox())!;
  expect(s.y >= b.y + b.height || s.y + s.height <= b.y).toBe(true);

  // scrolled up under the toolbar, the toolbar still takes the taps
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await page.mouse.wheel(0, b.y - c.y - 14);
  await page.getByRole("button", { name: "Zoom in" }).click({ timeout: 3000 });
});
