import { expect, test as plain } from "@playwright/test";
import { test } from "./settings-open";

test("rotation, corner radius, border and shadow edit a shape", async ({ page }) => {
  await page.goto(`/app/d/e2e-inspector-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const canvas = page.getByLabel("Design canvas");
  const box = (await canvas.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.keyboard.press("r");
  await page.mouse.move(cx - 80, cy - 60);
  await page.mouse.down();
  await page.mouse.move(cx + 80, cy + 60, { steps: 4 });
  await page.mouse.up();

  const inspector = page.getByLabel("Inspector");
  const set = async (label: string, v: string) => {
    const f = inspector.getByLabel(label, { exact: true });
    await f.fill(v);
    await f.press("Enter");
    return f;
  };
  await expect(await set("Rotation", "375")).toHaveValue("15");
  const corners = inspector.getByRole("slider", { name: "Corners" });
  await corners.fill("40");
  await expect(corners).toHaveValue("40");
  const width = await set("Border width", "4");
  await expect(width).toHaveValue("4");

  await canvas.focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(width).toHaveValue("0");

  const soft = inspector.getByRole("radio", { name: "Soft" });
  await soft.click();
  await expect(soft).toHaveAttribute("aria-checked", "true");
  await expect(inspector.getByRole("radio", { name: "None" })).toHaveAttribute(
    "aria-checked",
    "false",
  );
});

test("a drawing flips by its key and by its button", async ({ page }) => {
  await page.goto(`/app/d/e2e-flip-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.getByRole("button", { name: "Elements" }).click();
  await page.getByLabel("Search elements").fill("arrow");
  await expect(page.getByRole("heading", { name: "Best matches" })).toBeVisible();
  await page.getByRole("button", { name: "Add arrow", exact: true }).click();
  const inspector = page.getByLabel("Inspector");
  const [across, down] = ["Flip horizontal", "Flip vertical"].map((name) =>
    inspector.getByRole("button", { name }),
  );
  await expect(across!).toHaveAttribute("aria-pressed", "false");
  await page.getByLabel("Design canvas").focus();
  await page.keyboard.press("Shift+h");
  await expect(across!).toHaveAttribute("aria-pressed", "true");
  await down!.click();
  await across!.click();
  await expect(down!).toHaveAttribute("aria-pressed", "true");
  await expect(across!).toHaveAttribute("aria-pressed", "false");
});

plain("the settings are there on a wide window until closed for good", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/app?template=night-shift");
  await page.waitForURL(/\/app\/d\//);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const inspector = page.getByLabel("Inspector");
  await expect(inspector.getByRole("heading", { name: "Page" })).toBeVisible();
  await expect(inspector.getByRole("region", { name: "Layers" })).toBeVisible();
  await inspector.getByRole("button", { name: "Close settings" }).click();
  await expect(inspector).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await expect(inspector).toHaveCount(0);
  await page.getByLabel("Design canvas").focus();
  await page.keyboard.press("ControlOrMeta+a");
  const bar = page.getByRole("toolbar", { name: "Selection" });
  await bar.getByRole("button", { name: "All settings" }).click();
  await expect(inspector.getByRole("heading", { name: /layers$/ })).toBeVisible();
  await page.reload();
  await expect(inspector).toBeVisible();
});

plain("a smaller window starts with the canvas and the agent", async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 800 });
  await page.goto("/app?template=night-shift");
  await page.waitForURL(/\/app\/d\//);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await expect(page.getByLabel("Inspector")).toHaveCount(0);
});

plain("a tablet shows one panel at a time and keeps the whole page in view", async ({ page }) => {
  await page.setViewportSize({ width: 834, height: 1000 });
  await page.goto("/app?template=open-studio");
  await page.waitForURL(/\/app\/d\//);
  await expect(page.getByText("Saved on this device")).toBeAttached();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await expect(dock).toBeVisible();
  await page.getByRole("button", { name: "Settings and layers" }).click();
  await expect(page.getByLabel("Inspector")).toBeVisible();
  await expect(dock).toBeHidden();
  await page.getByRole("button", { name: "Ask Arture" }).first().click();
  await expect(dock).toBeVisible();
  await expect(page.getByLabel("Inspector")).toHaveCount(0);
});

plain("on a phone the page stays in view above the open panel", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/app/d/e2e-phone-${Date.now()}`);
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await expect(dock.getByText("What are we making?")).toBeInViewport();
  const canvas = (await page.getByLabel("Design canvas").boundingBox())!;
  const panel = (await dock.boundingBox())!;
  expect(canvas.height).toBeGreaterThan(250);
  expect(canvas.y + canvas.height).toBeLessThanOrEqual(panel.y + 1);
});

test("a page takes a gradient, and a line of text bends and straightens", async ({ page }) => {
  await page.goto(`/app/d/e2e-curve-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const canvas = page.getByLabel("Design canvas");
  const inspector = page.getByLabel("Inspector");
  await canvas.focus();
  const kind = inspector.getByRole("radiogroup", { name: "Background type" });
  await kind.getByRole("radio", { name: "Gradient" }).click();
  await inspector.getByRole("button", { name: "Gradient #1e3a8a to #38bdf8" }).click();
  await expect(inspector.getByLabel("Start colour")).toHaveValue("#1e3a8a");
  await inspector.getByLabel("Angle").fill("180");
  await expect(inspector.getByLabel("Angle")).toHaveValue("180");
  await kind.getByRole("radio", { name: "Solid" }).click();
  await expect(inspector.getByLabel("Background", { exact: true })).toHaveValue("#1e3a8a");

  await page.keyboard.press("t");
  const box = (await canvas.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByLabel("Edit text")).toBeFocused();
  await page.keyboard.type("Harbour lights");
  await page.keyboard.press("Escape");
  const curve = inspector.getByRole("slider", { name: "Curve" });
  const [width, height] = ["W", "H"].map((name) => inspector.getByLabel(name, { exact: true }));
  await expect(curve).toHaveValue("0");
  const flat = Number(await height!.inputValue());
  await curve.fill("180");
  // the box follows the letters
  await expect.poll(async () => Number(await height!.inputValue())).toBeGreaterThan(flat * 1.5);
  const bent = Number(await width!.inputValue());

  // its corner makes the letters bigger, since a bent line has nothing to wrap
  const words = inspector.getByLabel("Text content");
  await expect(words).toHaveValue("Harbour lights");
  await page.getByRole("button", { name: "Larger text" }).click();
  await expect.poll(async () => Number(await width!.inputValue())).toBeGreaterThan(bent * 1.1);

  await curve.fill("0");
  await expect.poll(async () => Number(await height!.inputValue())).toBeLessThan(flat * 1.4);

  // two lines have no curve to offer
  await words.fill("Harbour\nlights");
  await words.blur();
  await expect(curve).toHaveCount(0);
});
