import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { fullDisk } from "./full-disk";

test.use({ viewport: { width: 1280, height: 760 } });

const field = (page: Page) => page.getByRole("textbox", { name: /^Cell [A-Z]/ });
const bar = (page: Page) => page.getByRole("textbox", { name: /^Contents of/ });
const box = (page: Page) => page.getByRole("textbox", { name: "Cell or area" });
const where = async (page: Page, r: number, c: number) => {
  const b = (await page.locator("canvas").boundingBox())!;
  return [b.x + 44 + c * 104 + 50, b.y + 24 + r * 24 + 12] as const;
};
async function drag(page: Page, a: readonly [number, number], b: readonly [number, number]) {
  await page.mouse.move(...a);
  await page.mouse.down();
  await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 3 });
  await page.mouse.move(...b, { steps: 4 });
  await page.mouse.up();
}
async function open(page: Page) {
  await page.goto(`/app/x/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await expect(field(page)).toBeFocused();
}
async function go(page: Page, ref: string) {
  await box(page).fill(ref);
  await box(page).press("Enter");
  await expect(field(page)).toBeFocused();
}
// what a cell shows, as it is said to a screen reader
async function shows(page: Page, ref: string, text: string) {
  await go(page, ref);
  await expect(field(page)).toHaveAccessibleName(`Cell ${ref}, ${text}`);
}
async function rows(page: Page, all: string[][]) {
  for (const row of all)
    for (const [i, text] of row.entries()) {
      await page.keyboard.type(text);
      await page.keyboard.press(i === row.length - 1 ? "Enter" : "Tab");
    }
}
const STOCK = [
  ["Item", "Price", "Count", "Total"],
  ["Clay pots", "12.5", "40", "=B2*C2"],
  ["Seed trays", "3.2", "125"],
  ["Watering cans", "18", "22"],
];

test("types, calculates, fills, steps back and forth, and is there after a reload", async ({
  page,
}) => {
  await open(page);
  await rows(page, STOCK);
  await shows(page, "D2", "500");
  // the small square, pulled down two rows
  const [x, y] = await where(page, 1, 3);
  await drag(page, [x + 53, y + 11], await where(page, 3, 3));
  await shows(page, "D4", "396");
  await expect(bar(page)).toHaveValue("=B4*C4");
  await go(page, "D2:D4");
  await expect(page.getByLabel("Of what is chosen")).toContainText("Sum 1296");
  await expect(page.getByLabel("Of what is chosen")).toContainText("Count 3");
  await page.keyboard.press("ControlOrMeta+z");
  await shows(page, "D4", "empty");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await shows(page, "D3", "400");
  // a cell others hang on
  await go(page, "B2");
  await page.keyboard.type("10");
  await page.keyboard.press("Enter");
  await shows(page, "D2", "400");
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(field(page)).toBeFocused();
  await shows(page, "D2", "400");
  await shows(page, "A4", "Watering cans");
});

test("a formula takes its cells from a click, and goes with rows that are put in", async ({
  page,
}) => {
  await open(page);
  await rows(page, STOCK);
  await go(page, "D5");
  await page.keyboard.type("=SU");
  await expect(page.getByRole("option", { name: /^SUM\b/ })).toBeVisible();
  await page.keyboard.press("Tab");
  await drag(page, await where(page, 1, 2), await where(page, 3, 2));
  await expect(field(page)).toHaveValue("=SUM(C2:C4");
  await page.keyboard.press("F4");
  await expect(field(page)).toHaveValue("=SUM($C$2:$C$4");
  await page.keyboard.press("Enter");
  await shows(page, "D5", "187");
  await expect(bar(page)).toHaveValue("=SUM($C$2:$C$4)");

  await page.mouse.click(...(await where(page, 2, 0)), { button: "right" });
  await page.getByRole("menuitem", { name: "Insert row above" }).click();
  await shows(page, "D6", "187");
  await expect(bar(page)).toHaveValue("=SUM($C$2:$C$5)");
  // over to a second sheet and back
  await page.getByRole("button", { name: "New sheet" }).click();
  await expect(page.getByRole("tab", { name: "Sheet2" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.type("=Sheet1!D6*2");
  await page.keyboard.press("Enter");
  await shows(page, "A1", "374");
  await page.getByRole("tab", { name: "Sheet1" }).dblclick();
  await page.getByRole("textbox", { name: "Name of the sheet" }).fill("Stock list");
  await page.keyboard.press("Enter");
  await page.getByRole("tab", { name: "Sheet2" }).click();
  await go(page, "A1");
  await expect(bar(page)).toHaveValue("='Stock list'!D6*2");
  // a mistake says what is wrong
  await go(page, "B1");
  await page.keyboard.type("=1/0");
  await page.keyboard.press("Enter");
  await go(page, "B1");
  await expect(page.getByText("It divides by zero")).toBeVisible();
});

test("sorts, filters and copies out and in", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  await rows(page, STOCK);
  await go(page, "B3");
  await page.getByRole("button", { name: "Sort and filter" }).click();
  await page.getByRole("menuitem", { name: "Sort A to Z" }).click();
  await shows(page, "A1", "Item");
  await shows(page, "A2", "Seed trays");
  await shows(page, "A4", "Watering cans");
  await shows(page, "D3", "500");

  await page.keyboard.press("ControlOrMeta+Shift+l");
  await go(page, "A1");
  await page.keyboard.press("Alt+ArrowDown");
  await page.getByRole("checkbox", { name: "Clay pots" }).uncheck();
  await page.getByRole("button", { name: "Apply" }).click();
  await go(page, "A2");
  await page.keyboard.press("ArrowDown");
  await expect(field(page)).toHaveAccessibleName("Cell A4, Watering cans");
  await page.keyboard.press("ControlOrMeta+Shift+l");

  await go(page, "A2:B4");
  await page.keyboard.press("ControlOrMeta+c");
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toBe("Seed trays\t3.2\nClay pots\t12.5\nWatering cans\t18");
  await go(page, "F2");
  await page.keyboard.press("ControlOrMeta+v");
  await shows(page, "G4", "18");
  await page.evaluate(() => navigator.clipboard.writeText("1\t2\n$3\t45%"));
  await go(page, "F8");
  await page.keyboard.press("ControlOrMeta+v");
  await shows(page, "G9", "45%");
});

test("finds and replaces, freezes, merges and hides", async ({ page }) => {
  await open(page);
  await rows(page, STOCK);
  await page.keyboard.press("ControlOrMeta+h");
  const find = page.getByRole("search");
  await find.getByRole("textbox", { name: "Find" }).fill("trays");
  await expect(find.getByText("1 of 1")).toBeVisible();
  await find.getByRole("textbox", { name: "Replace with" }).fill("boxes");
  await find.getByRole("button", { name: "All" }).click();
  await page.keyboard.press("Escape");
  await shows(page, "A3", "Seed boxes");

  await page.getByRole("button", { name: "Freeze" }).click();
  await page.getByRole("menuitem", { name: "First row", exact: true }).click();
  await go(page, "A300");
  // the first row still stands at the top
  await page.mouse.click(...(await where(page, 0, 0)));
  await expect(field(page)).toHaveAccessibleName("Cell A1, Item");

  await page.keyboard.press("ControlOrMeta+Home");
  await page.mouse.click(...(await where(page, 1, 0)));
  await expect(field(page)).toHaveAccessibleName("Cell A2, Clay pots");
  await go(page, "A6:C7");
  await page.getByRole("button", { name: "Merge cells" }).click();
  await page.keyboard.type("Notes");
  await page.keyboard.press("Enter");
  await page.mouse.click(...(await where(page, 6, 2)));
  await expect(field(page)).toHaveAccessibleName("Cell A6, Notes");
});

for (const mode of ["light", "dark"] as const)
  test(`has no violations, ${mode}`, async ({ page }) => {
    await page.addInitScript((m) => localStorage.setItem("theme", m), mode);
    await open(page);
    await rows(page, STOCK);
    const check = async () =>
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
    await check();
    await page.keyboard.type("=SUM(");
    await check();
    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+h");
    await check();
  });

test("a sheet open in two tabs is the same in both, formulas too", async ({ page, context }) => {
  await open(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(field(other)).toBeFocused();
  await rows(page, [["2"], ["3"], ["=A1+A2"]]);
  await shows(other, "A3", "5");
  await go(other, "A1");
  await other.keyboard.type("10");
  await other.keyboard.press("Enter");
  await shows(page, "A3", "13");
});

test("a cell typed while the disk is full is kept in the end", async ({ page }) => {
  const disk = await fullDisk(page);
  await open(page);
  await disk.fill();
  await page.keyboard.type("Kept");
  await page.keyboard.press("Enter");
  await disk.recovers();
  await shows(page, "A1", "Kept");
});
