import { expect, type Page } from "@playwright/test";
import { test } from "./settings-open";

const centre = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("canvas[aria-label='Design canvas']")!;
    const d = c.getContext("2d")!.getImageData(c.width / 2, c.height / 2, 1, 1).data;
    return d[0]! > 200 && d[1]! < 60 ? "red" : "other";
  });

test("uploads focus on the subject, and the crop can be moved and zoomed", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`/app/d/e2e-crop-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  // flat red on the left, busy checks on the right
  const bytes = await page.evaluate(async () => {
    const c = new OffscreenCanvas(400, 200);
    const g = c.getContext("2d")!;
    g.fillStyle = "#ff0000";
    g.fillRect(0, 0, 400, 200);
    for (let y = 0; y < 200; y += 8)
      for (let x = 280; x < 400; x += 8) {
        g.fillStyle = (x + y) % 16 ? "#000" : "#fff";
        g.fillRect(x, y, 8, 8);
      }
    const b = await c.convertToBlob({ type: "image/png" });
    return [...new Uint8Array(await b.arrayBuffer())];
  });
  await page.getByRole("button", { name: "Uploads" }).click();
  await page
    .getByLabel("Choose images to upload")
    .setInputFiles({ name: "checks.png", mimeType: "image/png", buffer: Buffer.from(bytes) });
  const inspector = page.getByLabel("Inspector");
  await expect(inspector.getByRole("heading", { name: "checks" })).toBeVisible();
  await expect(inspector.getByRole("radio", { name: "Fill", exact: true })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  const pad = inspector.getByRole("slider", { name: "Crop focus" });
  expect(Number(await pad.getAttribute("aria-valuenow"))).toBeGreaterThan(60);

  // a square frame shows the checks around the focus, then the red side once moved left
  const field = (l: string) => inspector.getByLabel(l, { exact: true });
  const [x, w, h] = await Promise.all(
    ["X", "W", "H"].map(async (l) => Number(await field(l).inputValue())),
  );
  await field("W").fill(String(h));
  await field("W").press("Enter");
  await field("X").fill(String(Math.round(x! + (w! - h!) / 2)));
  await field("X").press("Enter");
  await expect.poll(() => centre(page)).toBe("other");
  await pad.focus();
  for (let i = 0; i < 8; i++) await pad.press("Shift+ArrowLeft");
  await expect(pad).toHaveAttribute("aria-valuenow", "0");
  await expect.poll(() => centre(page)).toBe("red");

  await inspector.getByLabel("Zoom").fill("250");
  await inspector.getByLabel("Zoom").press("Enter");
  await expect(inspector.getByLabel("Zoom")).toHaveValue("250");
  await inspector.getByRole("button", { name: "Auto focus" }).click();
  expect(Number(await pad.getAttribute("aria-valuenow"))).toBeGreaterThan(60);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(pad).toHaveAttribute("aria-valuenow", "0");

  // on the canvas: double-click, drag the photo left to bring its right side in, scroll to zoom
  const c = (await page.getByLabel("Design canvas").boundingBox())!;
  const [cx, cy] = [c.x + c.width / 2, c.y + c.height / 2];
  await page.mouse.dblclick(cx, cy);
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx - 300, cy, { steps: 6 });
  await page.mouse.up();
  await expect
    .poll(async () => Number(await pad.getAttribute("aria-valuenow")))
    .toBeGreaterThan(60);
  await expect.poll(() => centre(page)).toBe("other");
  await page.mouse.move(cx, cy);
  await page.mouse.wheel(0, -200);
  await expect
    .poll(async () => Number(await inspector.getByLabel("Zoom").inputValue()))
    .toBeGreaterThan(300);
  // esc ends it, so a drag moves the layer again
  const before = await field("X").inputValue();
  await page.keyboard.press("Escape");
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 40, cy, { steps: 4 });
  await page.mouse.up();
  await expect(field("X")).not.toHaveValue(before);
  expect(errors).toEqual([]);
});
