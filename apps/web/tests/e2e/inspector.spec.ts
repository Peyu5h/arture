import { expect, test } from "@playwright/test";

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
