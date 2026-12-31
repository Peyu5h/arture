import { expect, type Page, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import { PDFName, PDFString } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { at, count, openPdf, sample, save, texts, tool, upload } from "./pdf-kit";

const panel = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Panels" }).getByRole("button", { name }).click();

test("a note is written, listed, and a comment in the saved file", async ({ page }) => {
  await openPdf(page, [upload("Lease.pdf", await sample(["Rent is due in May", "two"]))]);
  await count(page, "2 pages");
  await tool(page, "Note");
  const spot = await at(page, 200, 120);
  await page.mouse.click(spot.x, spot.y);
  const note = page.getByRole("textbox", { name: "Note" });
  await expect(note).toBeFocused();
  await note.fill("Ask for June");
  await page.keyboard.press("Escape");
  await expect(note).toBeHidden();
  await panel(page, "Notes");
  await page.getByRole("button", { name: "Ask for June" }).click();
  await expect(note).toHaveValue("Ask for June");
  await page.keyboard.press("Escape");
  const { bytes } = await save(page);
  const doc = await getDocument({ data: bytes.slice() }).promise;
  const [comment] = await (await doc.getPage(1)).getAnnotations();
  expect(comment).toMatchObject({ subtype: "Text", contentsObj: { str: "Ask for June" } });
  // opened again it is a comment that came with the file
  await openPdf(page, [upload("Again.pdf", bytes)]);
  await panel(page, "Notes");
  await expect(page.getByText("In the file")).toBeVisible();
  await expect(page.getByText("Ask for June")).toBeVisible();
});

test("words are replaced everywhere in one step, and the old ones are gone", async ({ page }) => {
  await openPdf(page, [
    upload("Lease.pdf", await sample(["Rent is due in May", "nothing here", "May and may"])),
  ]);
  await count(page, "3 pages");
  await panel(page, "Find");
  await page.getByLabel("Find in the file").fill("may");
  await expect(page.getByRole("status").getByText("1 of 3")).toBeVisible();
  await page.getByLabel("Replace with").fill("June");
  await page.getByRole("button", { name: "Replace", exact: true }).click();
  await expect(page.getByRole("status").getByText("1 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Replace all" }).click();
  await expect(page.getByText("Replaced in 2 places")).toBeVisible();
  await expect(page.getByText("Not found")).toBeVisible();
  const { bytes } = await save(page);
  expect(await texts(bytes)).toEqual(["Rent is due in June", "nothing here", "June and June"]);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("status").getByText("1 of 2")).toBeVisible();
});

test("links of the file can be followed", async ({ page }) => {
  const file = await sample(["one", "two", "three"], (p, n) => {
    if (n) return;
    const { context } = p.doc;
    const link = (rect: number[], more: object) =>
      p.node.addAnnot(
        context.register(
          context.obj({ Type: "Annot", Subtype: "Link", Rect: rect, Border: [0, 0, 0], ...more }),
        ),
      );
    link([60, 380, 160, 400], {
      A: { Type: "Action", S: "URI", URI: PDFString.of("https://example.com/terms") },
    });
    link([60, 340, 160, 360], { A: { S: "URI", URI: PDFString.of("javascript:alert(1)") } });
  });
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.load(file);
  const [first, , third] = doc.getPages();
  first!.node.addAnnot(
    doc.context.register(
      doc.context.obj({
        Type: "Annot",
        Subtype: "Link",
        Rect: [60, 300, 160, 320],
        Dest: [third!.ref, PDFName.of("Fit")],
      }),
    ),
  );
  await openPdf(page, [upload("Links.pdf", await doc.save())]);
  await count(page, "3 pages");
  const link = page.getByRole("link", { name: "https://example.com/terms" });
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.locator("a[href^=javascript]")).toHaveCount(0);
  await page.getByRole("button", { name: "Go to page 3" }).click();
  await expect(
    page.getByRole("complementary", { name: "Pages" }).locator("[data-page][aria-current]"),
  ).toHaveCount(1);
  await expect(link).toBeHidden();
});

test("an older version comes back, and a step undoes that", async ({ page }) => {
  await openPdf(page, [upload("Lease.pdf", await sample(["one", "two"]))]);
  await count(page, "2 pages");
  await panel(page, "History");
  await page.getByRole("button", { name: /Save this version/ }).click();
  await page.keyboard.press("Enter");
  await panel(page, "Pages");
  await page.getByRole("button", { name: "Delete page" }).click();
  await count(page, "1 page");
  await panel(page, "History");
  await page
    .getByRole("button", { name: /Restore/ })
    .first()
    .click();
  await panel(page, "Pages");
  await count(page, "2 pages");
  await page.getByRole("button", { name: "Undo" }).click();
  await count(page, "1 page");
});

test("the words are saved as a word file and as plain text", async ({ page }) => {
  await openPdf(page, [upload("Lease.pdf", await sample(["Rent is due", "in May"]))]);
  await count(page, "2 pages");
  const as = (name: string) => () =>
    page.getByRole("radiogroup", { name: "Format" }).getByRole("radio", { name }).click();
  const word = await save(page, as("Word"));
  expect(word.name).toBe("Lease.docx");
  const body = strFromU8(unzipSync(word.bytes)["word/document.xml"]!);
  expect(body).toContain("Rent is due");
  const text = await save(page, as("Text"));
  expect(text.name).toBe("Lease.txt");
  expect(strFromU8(text.bytes)).toBe("Rent is due\n\nin May");
});
