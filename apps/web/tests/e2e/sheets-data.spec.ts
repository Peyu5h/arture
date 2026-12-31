import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";

test.use({ viewport: { width: 1280, height: 760 } });

const field = (page: Page) => page.getByRole("textbox", { name: /^Cell [A-Z]/ });
async function go(page: Page, ref: string) {
  const box = page.getByRole("textbox", { name: "Cell or area" });
  await box.fill(ref);
  await box.press("Enter");
  await expect(field(page)).toBeFocused();
}
async function shows(page: Page, ref: string, text: string) {
  await go(page, ref);
  await expect(field(page)).toHaveAccessibleName(`Cell ${ref}, ${text}`);
}
const ROWS = [
  ["Task", "State", "Due", "Hours", "Paid"],
  ["Logo", "Done", "2027-01-08", "14", "TRUE"],
  ["Menu", "Doing", "2027-01-15", "22", "FALSE"],
  ["Photos", "Done", "2027-02-12", "9", "FALSE"],
];
async function open(page: Page) {
  await page.goto(`/app/x/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await expect(field(page)).toBeFocused();
  await page.evaluate(
    (text) => {
      const data = new DataTransfer();
      data.setData("text/plain", text);
      const e = new ClipboardEvent("paste", { clipboardData: data, bubbles: true });
      document.activeElement?.dispatchEvent(e);
    },
    ROWS.map((r) => r.join("\t")).join("\n"),
  );
  await shows(page, "D3", "22");
}
const panel = (page: Page, name: string) =>
  page.getByRole("navigation").getByRole("button", { name, exact: true }).click();
async function pick(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test("a list, a box to tick and limits keep a column tidy", async ({ page }) => {
  await open(page);
  await panel(page, "Choices");
  await go(page, "B2:B4");
  await pick(page, "What may stand here", "One of a list");
  // it begins with what stands there
  await expect(page.getByRole("list", { name: "Choices" }).getByRole("textbox")).toHaveCount(2);
  await go(page, "B3");
  await page.keyboard.press("Alt+ArrowDown");
  const menu = page.getByRole("dialog", { name: "Choices" });
  await expect(menu.getByRole("button", { name: "Doing" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await shows(page, "B3", "Done");
  await page.keyboard.type("Later");
  await page.keyboard.press("Enter");
  await expect(page.getByText("“Later” does not fit here")).toBeVisible();
  await shows(page, "B3", "Done");

  await go(page, "E2:E4");
  await pick(page, "What may stand here", "A box to tick");
  await go(page, "E3");
  await page.keyboard.press("Space");
  await shows(page, "E3", "TRUE");
  const canvas = (await page.locator("canvas").boundingBox())!;
  await page.mouse.click(canvas.x + 44 + 4 * 104 + 52, canvas.y + 24 + 3 * 24 + 12);
  await shows(page, "E4", "TRUE");

  await go(page, "D2:D4");
  await pick(page, "What may stand here", "A number");
  await page.getByLabel("To", { exact: true }).fill("40");
  await page.getByLabel("To", { exact: true }).press("Enter");
  await go(page, "D2");
  await page.keyboard.type("50");
  await page.keyboard.press("Enter");
  await expect(page.getByText("A number up to 40.")).toBeVisible();
  await shows(page, "D2", "14");
});

test("colours follow the cells, go out to excel and are taken back", async ({ page }) => {
  await open(page);
  await panel(page, "Highlight");
  await go(page, "D2:D4");
  await page.getByRole("button", { name: "Cells that match" }).click();
  await expect(page.getByLabel("Compare with")).toHaveValue("14");
  await go(page, "D2:D4");
  await page.getByRole("button", { name: "Bars", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "On this sheet" }).getByRole("listitem"),
  ).toHaveCount(2);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);

  await page.getByRole("button", { name: "Export" }).click();
  const saved = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /^Excel/ }).click();
  const parts: Buffer[] = [];
  for await (const part of await (await saved).createReadStream()) parts.push(part as Buffer);
  const sheet = strFromU8(unzipSync(Buffer.concat(parts))["xl/worksheets/sheet1.xml"]!);
  expect(sheet).toContain("<dataBar>");
  expect(sheet).toContain('operator="greaterThan"');

  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("region", { name: "On this sheet" })).toHaveCount(0);
});

test("a summary adds a table up by month, and follows it", async ({ page }) => {
  await open(page);
  await go(page, "B2");
  await panel(page, "Summary");
  await pick(page, "A row for each", "Due");
  await expect(page.getByRole("combobox", { name: "Dates" })).toHaveText("By month");
  await pick(page, "A column for each", "State");
  await page.getByRole("button", { name: "Make the table" }).click();
  await expect(page.getByRole("tab", { name: "Due summary" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await shows(page, "A3", "Jan 2027");
  await shows(page, "B3", "22");
  await shows(page, "C4", "9");
  await shows(page, "D5", "45");
  await page.getByRole("tab", { name: "Sheet1" }).click();
  await go(page, "D4");
  await page.keyboard.type("10");
  await page.keyboard.press("Enter");
  await page.getByRole("tab", { name: "Due summary" }).click();
  await shows(page, "C4", "10");
  await shows(page, "D5", "46");
});

test("any action is found by its name, and an older version comes back", async ({ page }) => {
  await open(page);
  await go(page, "D2:D4");
  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("percent");
  await page.keyboard.press("Enter");
  await shows(page, "D2", "1400%");

  await panel(page, "History");
  const side = page.getByRole("complementary", { name: "History" });
  await side.getByRole("button", { name: "Save this version" }).click();
  await expect(side.getByRole("textbox", { name: "Name of this version" })).toBeFocused();
  await page.keyboard.press("Enter");
  await go(page, "D2");
  await page.keyboard.type("5");
  await page.keyboard.press("Enter");
  await shows(page, "D2", "5%");
  await side.getByText("Saved by hand").first().hover();
  await side.getByRole("button", { name: "Restore Saved by hand" }).click();
  await shows(page, "D2", "1400%");
});
