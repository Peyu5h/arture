import { devices, expect, type Page, test } from "@playwright/test";

const { defaultBrowserType: _, ...pixel } = devices["Pixel 7"];
test.use(pixel);

const nav = (page: Page) => page.getByRole("navigation", { name: "Panels" });
async function open(page: Page) {
  await page.goto(`/app/v/e2e-${crypto.randomUUID()}`);
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
}
test("what is pressed is large enough, and the keyboard covers nothing", async ({ page }) => {
  await open(page);
  await nav(page).getByRole("button", { name: "Text" }).tap();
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
