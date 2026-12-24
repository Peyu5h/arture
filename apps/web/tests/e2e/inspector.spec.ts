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
  // a radius past half the short side is clamped
  const radius = await set("Corner radius", "9999");
  await expect(radius).not.toHaveValue("9999");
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

plain("settings stay away until asked for, then stay for good", async ({ page }) => {
  await page.goto("/app?template=night-shift");
  await page.waitForURL(/\/app\/d\//);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const inspector = page.getByLabel("Inspector");
  await expect(inspector).toHaveCount(0);
  await page.getByLabel("Design canvas").focus();
  await page.keyboard.press("ControlOrMeta+a");
  const bar = page.getByRole("toolbar", { name: "Selection" });
  await bar.getByRole("button", { name: "All settings" }).click();
  await expect(inspector.getByRole("heading", { name: /layers$/ })).toBeVisible();
  await page.reload();
  await expect(inspector).toBeVisible();
  await inspector.getByRole("button", { name: "Close settings" }).click();
  await expect(inspector).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await expect(inspector).toHaveCount(0);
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
