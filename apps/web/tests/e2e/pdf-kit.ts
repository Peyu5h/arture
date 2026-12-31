import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { PDFDocument, type PDFPage, StandardFonts } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

export const PAGE = { w: 400, h: 500 };
type Upload = { name: string; mimeType: string; buffer: Buffer };

export const upload = (name: string, bytes: Uint8Array): Upload => ({
  name,
  mimeType: "application/pdf",
  buffer: Buffer.from(bytes),
});

// a file with these words on its pages, each 60 px from the top and the left
export async function sample(words: string[], more?: (page: PDFPage, n: number) => void) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.TimesRoman);
  words.forEach((text, n) => {
    const page = doc.addPage([PAGE.w, PAGE.h]);
    page.setFont(font);
    page.setFontSize(20);
    page.drawText(text, { x: 60, y: PAGE.h - 60 });
    more?.(page, n);
  });
  return doc.save();
}

export const list = (page: Page) => page.getByRole("complementary", { name: "Pages" });
export const thumb = (page: Page, n: number) =>
  list(page).getByRole("button", { name: `Page ${n}`, exact: true });
// it may be in the menu of the tools that are like it
export async function tool(page: Page, name: string) {
  const bar = page.getByRole("toolbar", { name: "Tools" });
  const button = bar.getByRole("button", { name, exact: true });
  if (await button.count()) return button.click();
  for (const more of await bar.getByRole("button", { name: /^More like/ }).all()) {
    await more.click();
    const item = page.getByRole("menuitem", { name });
    if (await item.count()) return item.click();
    await page.keyboard.press("Escape");
  }
  throw new Error(`There is no tool called ${name}`);
}
export const count = (page: Page, text: string) =>
  expect(list(page).getByRole("heading", { name: text })).toBeVisible();

export async function openPdf(page: Page, files: Upload[]) {
  await page.goto(`/app/f/${randomUUID()}`);
  await page.getByLabel("Choose files").setInputFiles(files);
}

// a point of the first page, seen from its top left corner, on the screen as it opens
export async function at(page: Page, x: number, y: number) {
  const r = (await page.getByLabel("Pages of the file").boundingBox())!;
  const side = Math.min(32, r.width * 0.04);
  const zoom = Math.min(1.75, (r.width - 2 * side) / PAGE.w);
  return { x: r.x + r.width / 2 + (x - PAGE.w / 2) * zoom, y: r.y + side + y * zoom };
}
export async function drag(page: Page, a: [number, number], b: [number, number]) {
  const [from, to] = [await at(page, ...a), await at(page, ...b)];
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
}

export async function save(page: Page, wish?: () => Promise<void>) {
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await wish?.();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download" }).click(),
  ]);
  return {
    name: file.suggestedFilename(),
    bytes: new Uint8Array(readFileSync(await file.path())),
  };
}

// what the pages of a file say to any other reader, and how they are turned
export async function says(bytes: Uint8Array, password?: string) {
  const doc = await getDocument({ data: bytes.slice(), verbosity: 0, password }).promise;
  return Promise.all(
    Array.from({ length: doc.numPages }, async (_, i) => {
      const page = await doc.getPage(i + 1);
      const { items } = await page.getTextContent();
      const text = items.map((x) => ("str" in x ? x.str : "")).join(" ");
      return { text: text.replace(/\s+/g, " ").trim(), turn: page.rotate };
    }),
  );
}
export const texts = async (bytes: Uint8Array) => (await says(bytes)).map((p) => p.text);
