import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";

test.use({ viewport: { width: 1280, height: 800 } });

const STOCK = resolve("../../packages/sheet/tests/files/stock.xlsx");
const field = (page: Page) => page.getByRole("textbox", { name: /^Cell [A-Z]/ });
async function shows(page: Page, ref: string, text: string | RegExp) {
  const box = page.getByRole("textbox", { name: "Cell or area" });
  await box.fill(ref);
  await box.press("Enter");
  const name = typeof text === "string" ? `Cell ${ref}, ${text}` : text;
  await expect(field(page)).toHaveAccessibleName(name);
}
async function save(page: Page, kind: string) {
  await page.getByRole("button", { name: "Export" }).click();
  const file = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: kind }).click();
  const d = await file;
  return { name: d.suggestedFilename(), bytes: readFileSync(await d.path()) };
}

test("an excel file opens, is worked on, and goes out again", async ({ page }) => {
  await page.goto("/app?make=sheet");
  await page.getByLabel("Choose a spreadsheet").setInputFiles(STOCK);
  await expect(page).toHaveURL(/\/app\/x\//);
  await shows(page, "D2", "$500.00");
  await shows(page, "E3", "2026-02-06 14:30");
  await shows(page, "D6", "1296");
  await expect(page.getByLabel("Sheet title")).toHaveValue("stock");
  await page.keyboard.press("ArrowDown");
  await shows(page, "B2", "$12.50");
  await page.keyboard.type("20");
  await page.keyboard.press("Enter");
  await shows(page, "D2", "$800.00");
  const charts = page.getByLabel(/^Chart(?! type)/);
  const had = await charts.count();
  await page.getByRole("textbox", { name: "Cell or area" }).fill("A1:C3");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Chart", exact: true }).click();
  await page.getByRole("menuitem", { name: "Line", exact: true }).click();
  await expect.poll(() => charts.count()).toBeGreaterThan(had);

  const { name, bytes } = await save(page, "Excel");
  expect(name).toBe("stock.xlsx");
  const files = unzipSync(bytes);
  const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]!);
  expect(sheet).toMatch(/<c r="D2"[^>]*><f>B2\*C2<\/f><v>800<\/v>/);
  const drawn = [1, 2].map((n) => strFromU8(files[`xl/charts/chart${n}.xml`]!)).join();
  expect(drawn).toContain("<c:barChart>");
  expect(drawn).toContain("<c:lineChart>");
  // and it is all there after a reload, without the file
  await page.reload();
  await shows(page, "D2", "$800.00");
});

test("rows from a list open as they are, and go out as they are shown", async ({ page }) => {
  await page.goto("/app");
  await page.getByLabel("Choose files to import").setInputFiles({
    name: "Members.csv",
    mimeType: "text/csv",
    // from an older program: é and £ are one byte each
    buffer: Buffer.from('Name;Fee;Code\r\nZo\xe9;"\xa312.50";007\r\n"Lee; Ann";8;12\r\n', "latin1"),
  });
  await expect(page).toHaveURL(/\/app\/x\//);
  await shows(page, "A2", "Zoé");
  await shows(page, "B2", "£12.50");
  await shows(page, "C2", "007");
  await shows(page, "A3", "Lee; Ann");
  const { name, bytes } = await save(page, "CSV");
  expect(name).toBe("Members.csv");
  expect(bytes.toString("utf8")).toBe("\uFEFFName,Fee,Code\r\nZoé,£12.50,007\r\nLee; Ann,8,12");
});

test("a sheet begins with something on it, or with the rows that were pasted", async ({ page }) => {
  await page.goto("/app?make=sheet");
  const starts = page.getByRole("region", { name: "Start with a sheet" });
  await starts.getByRole("button", { name: /Monthly budget/ }).click();
  await expect(page).toHaveURL(/\/app\/x\//);
  await shows(page, "D10", "145.90");
  await expect(page.getByLabel("Sheet title")).toHaveValue("Monthly budget");
  await expect(page.getByLabel(/^Chart/).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();

  await page.goto("/app?make=sheet");
  await page.getByLabel("Rows for the sheet").fill("Day,Visits\nMonday,12\nTuesday,=B2*2");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page).toHaveURL(/\/app\/x\//);
  await shows(page, "B3", "24");
});

test("a file that is not what it says is answered plainly", async ({ page }) => {
  await page.goto("/app?make=sheet");
  await page.getByLabel("Choose a spreadsheet").setInputFiles({
    ...{ name: "notes.xlsx", mimeType: "application/octet-stream" },
    buffer: Buffer.from("just words"),
  });
  await expect(page.getByText("notes.xlsx could not be opened")).toBeVisible();
  await expect(page.getByText("This is not an Excel file, or it is damaged.")).toBeVisible();
  await expect(field(page)).toBeVisible();
});
