import { devices, expect, type Page, test } from "@playwright/test";
import { clips, start } from "./video-kit";

const text = (page: Page) => page.locator("[data-type=text]");
const field = (page: Page) => page.getByRole("textbox", { name: "Text on the picture" });
const time = (page: Page) => page.locator("[data-time]");
const middle = async (page: Page) => {
  const b = (await page.getByLabel("Preview").boundingBox())!;
  return [b.x + b.width / 2, b.y + b.height / 2] as const;
};
const ruler = (page: Page, part: number) =>
  page.locator("[data-ruler]").evaluate((el, part) => {
    const b = el.closest("section")!.getBoundingClientRect();
    const at = { clientX: b.left + 76 + (b.width - 76) * part, clientY: b.top + 8 };
    el.dispatchEvent(new PointerEvent("pointerdown", { ...at, bubbles: true }));
    window.dispatchEvent(new PointerEvent("pointerup", at));
  }, part);

async function addTitle(page: Page) {
  await page.getByRole("button", { name: "Text", exact: true }).click();
  await page.getByRole("button", { name: "Add title" }).click();
  await expect(field(page)).toBeFocused();
}

const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["Pixel 7"];
for (const [size, use] of Object.entries({
  desktop: { viewport: { width: 1440, height: 900 } },
  phone: { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch },
}))
  test.describe(size, () => {
    test.use(use);
    const phone = size === "phone";
    const press = (page: Page, x: number, y: number) =>
      phone ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);

    test("new text is ready to type, and one undo takes the typing back", async ({ page }) => {
      await start(page);
      await addTitle(page);
      // nothing covers the picture that is being typed on
      await expect(page.getByRole("button", { name: "Add title" })).toHaveCount(phone ? 0 : 1);
      await page.keyboard.type("Day one");
      await expect(text(page)).toHaveAttribute("aria-label", /^Day one,/);
      await page.keyboard.press("Escape");
      await expect(field(page)).toHaveCount(0);
      await expect(text(page)).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("button", { name: "Undo" }).click();
      await expect(text(page)).toHaveAttribute("aria-label", /^Your title,/);
      await page.getByRole("button", { name: "Undo" }).click();
      await expect(clips(page)).toHaveCount(1);
    });

    for (const part of [0, 0.3, 0.9])
      test(`text is edited from a playhead ${part * 100}% along`, async ({ page }) => {
        await start(page);
        await addTitle(page);
        await page.keyboard.press("Escape");
        // the footage is chosen, as it is after an import, and the playhead is anywhere
        await clips(page)
          .last()
          .click({ position: { x: 90, y: 40 } });
        await ruler(page, part);
        const box = (await text(page).boundingBox())!;
        await press(page, box.x + 40, box.y + 12);
        await expect(text(page)).toHaveAttribute("aria-pressed", "true");
        await expect(page.locator("[data-handle=turn]")).toBeVisible();
        const [x, y] = await middle(page);
        await press(page, x, y);
        await press(page, x, y);
        await expect(field(page)).toBeFocused();
        await page.keyboard.type("Changed");
        await expect(text(page)).toHaveAttribute("aria-label", /^Changed,/);
        // pressing elsewhere ends it
        await press(page, x, y - 60);
        await expect(field(page)).toHaveCount(0);
        await expect(text(page)).toHaveAttribute("aria-label", /^Changed,/);
      });

    test("a press on the picture while it plays stops it and picks what is there", async ({
      page,
    }) => {
      await start(page);
      await addTitle(page);
      await page.keyboard.press("Escape");
      await clips(page)
        .last()
        .click({ position: { x: 90, y: 40 } });
      await page.getByRole("button", { name: "Play", exact: true }).click();
      await expect(time(page)).not.toHaveText("00:00:00");
      await press(page, ...(await middle(page)));
      await expect(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
      await expect(text(page)).toHaveAttribute("aria-pressed", "true");
    });
  });

test("a text is typed on, nudged, turned, wrapped and removed on the picture", async ({ page }) => {
  await start(page);
  await addTitle(page);
  await page.keyboard.press("Escape");
  const x = page.getByLabel("X", { exact: true });
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(x).toHaveValue("11");
  await expect(time(page)).toHaveText("00:00:00");
  // a letter starts typing over it, though it is a shortcut elsewhere
  await page.keyboard.type("split me now");
  await expect(field(page)).toHaveValue("split me now");
  await page.keyboard.press("Escape");

  const pull = async (handle: string, dx: number, dy: number) => {
    const h = (await page.locator(`[data-handle="${handle}"]`).boundingBox())!;
    await page.mouse.move(h.x + 12, h.y + 12);
    await page.mouse.down();
    await page.mouse.move(h.x + 12 + dx, h.y + 12 + dy, { steps: 5 });
    await page.mouse.up();
  };
  const high = async () =>
    (await page.locator('[data-handle="11"]').boundingBox())!.y -
    (await page.locator('[data-handle="1-1"]').boundingBox())!.y;
  const one = await high();
  await pull("right", -110, 0);
  expect(await high()).toBeGreaterThan(one * 1.8);
  await pull("turn", 200, -60);
  await expect(page.getByLabel("Rotation, in degrees")).not.toHaveValue("0");
  await pull("11", 60, 60);
  await expect(page.getByLabel("Size, in percent")).not.toHaveValue("100");
  for (let i = 0; i < 6; i++) await page.keyboard.press("Control+z");
  await expect(text(page)).toHaveAttribute("aria-label", /^Your title,/);
  await expect(x).toHaveValue("0");
  await page.locator("[data-stage]").focus();
  await page.keyboard.press("Delete");
  await expect(clips(page)).toHaveCount(1);
});

test("double click on the timeline types into a text", async ({ page }) => {
  await start(page);
  await addTitle(page);
  await page.keyboard.press("Escape");
  await ruler(page, 0.95);
  await text(page).dblclick();
  await expect(field(page)).toBeFocused();
  await page.keyboard.type("From below");
  await expect(text(page)).toHaveAttribute("aria-label", /^From below,/);
});

test("the right click menu on the picture types into a text and reaches what lies under it", async ({
  page,
}) => {
  await start(page);
  await addTitle(page);
  await page.keyboard.press("Escape");
  const [x, y] = await middle(page);
  await page.mouse.click(x, y, { button: "right" });
  await page.getByRole("menuitem", { name: "Edit the text" }).click();
  await expect(field(page)).toBeFocused();
  await page.keyboard.type("From the menu");
  await page.keyboard.press("Escape");
  await expect(text(page)).toHaveAttribute("aria-label", /^From the menu,/);
  await page.mouse.click(x, y, { button: "right" });
  await page.getByRole("menuitem", { name: "beach.mp4" }).click();
  await expect(clips(page).last()).toHaveAttribute("aria-pressed", "true");
  await expect(text(page)).toHaveAttribute("aria-pressed", "false");
});
