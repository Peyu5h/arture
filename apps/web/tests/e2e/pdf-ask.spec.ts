import { expect, type Page, test } from "@playwright/test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { count, openPdf, sample, save, says, texts, upload } from "./pdf-kit";

const panel = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Panels" }).getByRole("button", { name }).click();
async function ask(page: Page, words: string) {
  const box = page.getByPlaceholder("Ask about the file, or change it");
  await box.fill(words);
  await box.press("Enter");
}
const log = (page: Page) => page.getByRole("log");
async function done(page: Page, label: string) {
  await expect(log(page).getByText("Done. (offline model)").last()).toBeVisible({
    timeout: 20_000,
  });
  await expect(log(page).getByText(label).first()).toBeVisible();
}

test("the agent rewrites, marks, notes and adds, all in one step", async ({ page }) => {
  await openPdf(page, [
    upload("Lease.pdf", await sample(["Rent is due in May", "From May to July", "Nothing"])),
  ]);
  await count(page, "3 pages");
  await panel(page, "Ask Arture");
  await ask(page, "Move it to June");
  await done(page, "Change the month");
  const { bytes } = await save(page);
  expect(await texts(bytes)).toEqual([
    expect.stringMatching(/Rent is due in June.*Move it to June|Move it to June.*Rent is due/),
    "From June to July",
    "Nothing",
  ]);
  const doc = await getDocument({ data: bytes.slice() }).promise;
  const [note] = await (await doc.getPage(1)).getAnnotations();
  expect(note).toMatchObject({ contentsObj: { str: "Changed from May" } });
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  expect(await texts((await save(page)).bytes)).toEqual([
    "Rent is due in May",
    "From May to July",
    "Nothing",
  ]);
});

test("it answers from the pages, and is not told what is hidden", async ({ page }) => {
  await openPdf(page, [upload("Lease.pdf", await sample(["Signed by Maya Lind in Ghent"]))]);
  await panel(page, "Ask Arture");
  await ask(page, "Sum up this file");
  await expect(log(page).getByText("It says: 1| Signed by Maya Lind in Ghent")).toBeVisible({
    timeout: 20_000,
  });
  await ask(page, "Black out the names");
  await done(page, "Black out the name");
  await ask(page, "Sum up this file");
  await expect(log(page).getByText("It says: 1| Signed by [hidden] in Ghent")).toBeVisible({
    timeout: 20_000,
  });
  expect(await texts((await save(page)).bytes)).toEqual(["Signed by in Ghent"]);
});

test("it fills in a form, and leaves the signature to the person", async ({ page }) => {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.load(await sample(["Form"]));
  const [sheet] = doc.getPages();
  doc
    .getForm()
    .createTextField("name")
    .addToPage(sheet!, { x: 60, y: 300, width: 200, height: 24 });
  doc.getForm().createCheckBox("agree").addToPage(sheet!, { x: 60, y: 250, width: 16, height: 16 });
  await openPdf(page, [upload("Form.pdf", await doc.save())]);
  await panel(page, "Ask Arture");
  await ask(page, "Help me fill in this form");
  await done(page, "Fill in the form");
  await expect(page.getByRole("textbox", { name: "name", exact: true })).toHaveValue("Maya Lind");
  await expect(page.getByRole("checkbox", { name: "agree" })).toBeChecked();
});

test("it moves, turns and numbers pages by the numbers they had", async ({ page }) => {
  await openPdf(page, [upload("Two.pdf", await sample(["one", "two"]))]);
  await count(page, "2 pages");
  await panel(page, "Ask Arture");
  await ask(page, "Number the pages");
  await done(page, "Number the pages");
  expect(await says((await save(page)).bytes)).toEqual([
    { text: "two Page 1 of 2", turn: 0 },
    { text: "one Page 2 of 2", turn: 180 },
  ]);
});

test("a batch with a mistake changes nothing", async ({ page }) => {
  await openPdf(page, [upload("One.pdf", await sample(["one"]))]);
  await count(page, "1 page");
  await panel(page, "Ask Arture");
  await ask(page, "Do it wrong");
  await expect(log(page).getByText(/there is nothing called "nothing"/)).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.getByRole("button", { name: "Undo", exact: true }).first()).toBeDisabled();
  expect(await texts((await save(page)).bytes)).toEqual(["one"]);
});

test("it trims margins, by what both pages need", async ({ page }) => {
  await openPdf(page, [upload("Lease.pdf", await sample(["Short", "A much longer line"]))]);
  await count(page, "2 pages");
  await panel(page, "Ask Arture");
  await ask(page, "Take the margins off");
  await done(page, "Trim the margins");
  const doc = await getDocument({ data: (await save(page)).bytes.slice() }).promise;
  const [a, b] = await Promise.all([1, 2].map(async (n) => (await doc.getPage(n)).view));
  expect(a).toEqual(b);
  expect(a![2]! - a![0]!).toBeLessThan(300);
});

test("it presses the editor's own buttons, on the pages it names", async ({ page }) => {
  await openPdf(page, [upload("Lease.pdf", await sample(["One", "Two", "Three"]))]);
  await count(page, "3 pages");
  await panel(page, "Ask Arture");
  await ask(page, "do sign");
  await expect(log(page).getByText(/only the person can do "Sign"/)).toBeVisible();
  await ask(page, "do page-delete on 2-3");
  await done(page, "Changed the file");
  await panel(page, "Pages");
  await count(page, "1 page");
});
