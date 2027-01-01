import { devices, expect, type Page, test } from "@playwright/test";

const { defaultBrowserType: _, ...pixel } = devices["Pixel 7"];
test.use(pixel);

const nav = (page: Page) => page.getByRole("navigation", { name: "Panels" });
async function open(page: Page) {
  await page.goto(`/app/x/e2e-${crypto.randomUUID()}`);
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
}
const top = async (page: Page, name: string) =>
  (await page.getByRole("complementary", { name }).boundingBox())!.y;

test("a panel is pulled taller, and far down it closes", async ({ page }) => {
  await open(page);
  await nav(page).getByRole("button", { name: "Charts" }).tap();
  const half = await top(page, "Charts");
  const grip = (await page.getByRole("button", { name: "Make the panel taller" }).boundingBox())!;
  const at = { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x, at.y - 250, { steps: 5 });
  await page.mouse.up();
  expect(await top(page, "Charts")).toBeCloseTo(half - 250, -1);
  await page.getByRole("button", { name: /^Make the panel/ }).tap();
  const now = (await page.getByRole("button", { name: /^Make the panel/ }).boundingBox())!;
  await page.mouse.move(at.x, now.y + 5);
  await page.mouse.down();
  await page.mouse.move(at.x, 830, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole("complementary", { name: "Charts" })).toHaveCount(0);
});

test("what is pressed is large enough, and the keyboard covers nothing", async ({ page }) => {
  await open(page);
  await nav(page).getByRole("button", { name: "Charts" }).tap();
  const small = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        "button:not([aria-label^=Make]), select, input:not([type=file])",
      ),
    ].flatMap((el) => {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !(el as HTMLElement).checkVisibility({ visibilityProperty: true })) return [];
      const tight = Math.min(width, height) < 24;
      return tight && !el.closest("label") && !el.closest(".sr-only")
        ? [`${el.ariaLabel || el.textContent} ${width}x${height}`]
        : [];
    }),
  );
  expect(small).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(412);

  const tall = (await page.locator("header").first().locator("..").boundingBox())!.height;
  await page.evaluate(() => {
    Object.defineProperty(visualViewport!, "height", { value: innerHeight - 300 });
    visualViewport!.dispatchEvent(new Event("resize"));
  });
  await expect(nav(page)).toBeHidden();
  expect((await page.locator("header").first().locator("..").boundingBox())!.height).toBe(
    tall - 300,
  );
});

test("fingers choose, pull and type", async ({ page }) => {
  await open(page);
  const cell = (name: string) => page.getByRole("textbox", { name: new RegExp(`^Cell ${name},`) });
  const area = page.getByRole("textbox", { name: "Cell or area" });
  await page.touchscreen.tap(150, 300);
  await expect(area).toHaveValue("B7");
  // the keyboard stays away until something is typed
  await expect(cell("B7")).toHaveAttribute("inputmode", "none");
  await page.touchscreen.tap(150, 300);
  await expect(cell("B7")).toHaveAttribute("inputmode", "");
  await page.keyboard.type("12");
  await page.keyboard.press("Enter");
  await expect(area).toHaveValue("B8");
  await page.touchscreen.tap(150, 300);

  const grip = (await page.locator("[data-grip=end]").boundingBox())!;
  await page.mouse.move(grip.x + 8, grip.y + 8);
  await page.mouse.down();
  await page.mouse.move(grip.x + 78, grip.y + 48, { steps: 4 });
  await page.mouse.up();
  await expect(area).toHaveValue("B7:C9");
});
