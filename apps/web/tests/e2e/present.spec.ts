import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";

const strip = (page: Page) => page.getByRole("navigation", { name: "Slides" });
const slide = (page: Page, n: number) =>
  strip(page)
    .locator("[data-slide]")
    .nth(n - 1);
const names = (page: Page) =>
  strip(page)
    .locator("[data-slide]")
    .evaluateAll((l) => l.map((x) => x.getAttribute("data-slide")));
const stage = (page: Page) => page.getByRole("dialog", { name: "Presentation" });
const says = (page: Page) => stage(page).locator("[aria-live]");
const on = (page: Page, n: number) =>
  expect(says(page)).toContainText(new RegExp(`^Slide ${n}\\.`));
const start = async (page: Page) => {
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(stage(page)).toHaveAttribute("data-ready", "true", { timeout: 20_000 });
};

async function deck(page: Page, n: number) {
  await page.goto("/app");
  await page
    .getByRole("region", { name: "Start a design" })
    .getByRole("button", { name: /Presentation/ })
    .click();
  await expect(slide(page, 1)).toBeVisible({ timeout: 20_000 });
  for (let i = 2; i <= n; i++) {
    await strip(page).getByRole("button", { name: "Add slide" }).click();
    await expect(slide(page, i)).toHaveAttribute("aria-current", "page");
  }
}

test("presents from the open slide, passes over hidden ones and comes back to where it left", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await deck(page, 5);
  await slide(page, 3).click({ button: "right" });
  await page.getByRole("menuitem", { name: "Hide slide" }).click();
  await expect(slide(page, 3)).toHaveAccessibleName("Slide 3, hidden");
  await slide(page, 2).click();
  await start(page);
  await on(page, 2);
  expect(await page.evaluate(() => !!document.fullscreenElement)).toBe(true);

  // the slide is drawn on the screen's own pixels, and swapped in the same task as the key
  const size = await page.evaluate(() => {
    const now = () => document.querySelector<HTMLCanvasElement>("[data-ready] canvas")!;
    const before = now();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "PageDown" }));
    const c = now();
    const k = Math.min(innerWidth / 1920, innerHeight / 1080) * devicePixelRatio;
    return { new: c !== before, w: c.width - Math.floor(1920 * k + 1e-6) };
  });
  expect(size).toEqual({ new: true, w: 0 });
  await on(page, 4);
  await page.keyboard.press("PageUp");
  await on(page, 2);
  await page.keyboard.press("End");
  await on(page, 5);
  await page.keyboard.press("Space");
  await on(page, 5);
  await page.keyboard.press("Home");
  await on(page, 1);

  // a number goes anywhere, a hidden slide too
  await page.keyboard.press("3");
  await expect(stage(page).getByText("3", { exact: true })).toBeVisible();
  await page.keyboard.press("Enter");
  await on(page, 3);

  await page.keyboard.press("b");
  await expect(says(page)).toHaveText("The screen is black");
  await page.keyboard.press("ArrowRight");
  await on(page, 3);
  await page.mouse.click(300, 300);
  await on(page, 4);

  // the controls rest and come back with the pointer
  const bar = stage(page).getByRole("toolbar", { name: "Presentation controls" });
  await page.mouse.move(400, 300);
  await expect(bar).toHaveCSS("opacity", "1");
  await expect(bar).toContainText("4 / 5");
  await expect(bar).toHaveCSS("opacity", "0", { timeout: 6000 });

  // nothing typed on the stage reaches the design
  await page.keyboard.press("Delete");
  await page.keyboard.press("ControlOrMeta+z");
  await page.keyboard.press("Escape");
  await expect(stage(page)).toHaveCount(0);
  await expect(slide(page, 4)).toHaveAttribute("aria-current", "page");
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await expect(strip(page).locator("[data-slide]")).toHaveCount(5);
  await expect(slide(page, 3)).toHaveAccessibleName("Slide 3, hidden");
  expect(errors).toEqual([]);
});

test("notes are one undo step, stay out of exports and show in the presenter window", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await deck(page, 3);
  await slide(page, 2).click();
  const notes = page.getByRole("textbox", { name: "Speaker notes" });
  await notes.pressSequentially("Ask who has seen this before", { delay: 5 });
  await slide(page, 1).click();
  await expect(notes).toHaveValue("");
  await slide(page, 2).click();
  await expect(notes).toHaveValue("Ask who has seen this before");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(notes).toHaveValue("");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(notes).toHaveValue("Ask who has seen this before");

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("radio", { name: "SVG" }).click();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  const svg = await readFile((await (await file).path())!, "utf8");
  expect(svg).toMatch(/^<svg/);
  expect(svg).not.toContain("Ask who");

  const opened = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Presenting options" }).click();
  await page.getByRole("menuitem", { name: "With the presenter window" }).click();
  const desk = await opened;
  await expect(desk.getByRole("region", { name: "Notes" })).toContainText("Ask who has seen", {
    timeout: 20_000,
  });
  const here = (n: number) =>
    expect(strip(desk).getByRole("button", { name: `Slide ${n}`, exact: true })).toHaveAttribute(
      "aria-current",
      "true",
    );
  await here(2);
  await expect(desk.getByRole("region", { name: "Next slide" }).locator("canvas")).toBeVisible();

  // each one leads the other
  await expect(stage(page)).toHaveAttribute("data-ready", "true");
  await desk.keyboard.press("ArrowRight");
  await on(page, 3);
  await expect(desk.getByText("Last slide")).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await here(2);
  await strip(desk).getByRole("button", { name: "Slide 1", exact: true }).click();
  await on(page, 1);
  await desk.getByRole("button", { name: "Black screen" }).click();
  await expect(says(page)).toHaveText("The screen is black");
  await desk.getByRole("button", { name: "Black screen" }).click();

  // paused in one, paused in both
  await desk.getByRole("button", { name: "Pause the timer" }).click();
  const time = await desk.getByRole("timer").textContent();
  await page.waitForTimeout(1300);
  await expect(desk.getByRole("timer")).toHaveText(time!);
  await expect(stage(page).getByRole("timer")).toHaveText(time!);
  // space after a click on a button still goes on
  await desk.keyboard.press("Space");
  await on(page, 2);
  await expect(desk.getByRole("button", { name: "Start the timer" })).toBeVisible();
  await page.mouse.move(300, 300);
  await page.mouse.move(400, 300);
  await stage(page).getByRole("button", { name: "Previous slide" }).click();
  await page.keyboard.press("Space");
  await on(page, 2);

  // either goes on without the other
  await desk.getByRole("button", { name: "End show" }).click();
  await expect(stage(page)).toHaveCount(0);
  await expect(desk.getByRole("status")).toContainText("Not on screen");
  await desk.keyboard.press("End");
  await here(3);
  await start(page);
  await here(2);
  await desk.close();
  await page.keyboard.press("End");
  await on(page, 3);
});

test("says so when the browser blocks the presenter window", async ({ page }) => {
  await deck(page, 1);
  await page.evaluate(() => {
    window.open = () => null;
  });
  await start(page);
  await page.keyboard.press("s");
  await expect(page.getByText("Your browser blocked the presenter window")).toBeVisible();
  await on(page, 1);
});

test("a deck keeps its transition, and people who ask for less motion get a cut", async ({
  page,
}) => {
  await deck(page, 2);
  await slide(page, 1).click();
  await page.getByRole("button", { name: "Presenting options" }).click();
  await page.getByRole("menuitemradio", { name: "Push" }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  const moving = () =>
    page.evaluate(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
      return document.querySelectorAll("[data-ready] canvas").length;
    });
  await start(page);
  expect(await moving()).toBe(2);
  await expect(stage(page).locator("canvas")).toHaveCount(1);
  await page.keyboard.press("Home");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(stage(page).locator("canvas")).toHaveCount(1);
  expect(await moving()).toBe(1);
});

test("slides move, copy and go as a set, from the strip and from the grid of all slides", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await deck(page, 4);
  const [a, b, c, d] = await names(page);
  await slide(page, 1).click();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(slide(page, 1)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ControlOrMeta+ArrowRight");
  await expect.poll(() => names(page)).toEqual([c, a, b, d]);
  await expect(slide(page, 3)).toBeFocused();
  await page.keyboard.press("ControlOrMeta+d");
  await expect(strip(page).locator("[data-slide]")).toHaveCount(6);
  await page.keyboard.press("Delete");
  await expect.poll(() => names(page)).toEqual([c, a, b, d]);

  await strip(page).getByRole("button", { name: "All slides" }).click();
  const grid = page.getByRole("region", { name: "All slides" });
  await grid
    .locator("[data-slide]")
    .nth(0)
    .dragTo(grid.locator("[data-slide]").nth(2), {
      targetPosition: { x: 200, y: 40 },
    });
  await expect.poll(() => names(page)).toEqual([a, b, c, d]);
  await grid.getByRole("button", { name: "Slide 2", exact: true }).dblclick();
  await expect(grid).toHaveCount(0);
  await expect(slide(page, 2)).toHaveAttribute("aria-current", "page");
  await expect(slide(page, 2)).toBeFocused();

  // whole slides go to another design through the clipboard
  await page.getByRole("textbox", { name: "Speaker notes" }).fill("Came along");
  await slide(page, 2).click();
  await page.keyboard.press("ControlOrMeta+c");
  await deck(page, 1);
  await slide(page, 1).focus();
  await page.keyboard.press("ControlOrMeta+v");
  await expect(slide(page, 2)).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("textbox", { name: "Speaker notes" })).toHaveValue("Came along");
});
