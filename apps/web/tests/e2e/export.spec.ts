import { inflateSync } from "node:zlib";
import { expect, type Page, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

async function exportAs(page: Page, format: string, opts: { size?: string; pages?: string } = {}) {
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.getByRole("radio", { name: format, exact: true }).click();
  if (opts.size) await dialog.getByRole("radio", { name: opts.size }).click();
  if (opts.pages) await dialog.getByRole("radio", { name: opts.pages }).click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    dialog.getByRole("button", { name: "Download" }).click(),
  ]);
  const stream = await file.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(c as Buffer);
  return { name: file.suggestedFilename(), bytes: Buffer.concat(chunks) };
}

// text in the pdf's invisible layer is written as hex strings inside deflated content streams
function pdfText(bytes: Buffer) {
  const raw = bytes.toString("latin1");
  let out = "";
  for (const m of raw.matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
    try {
      const s = inflateSync(Buffer.from(m[1]!, "latin1")).toString("latin1");
      for (const h of s.matchAll(/<([0-9A-Fa-f]+)> Tj/g))
        out += Buffer.from(h[1]!, "hex").toString("latin1");
    } catch {}
  }
  return out;
}

test("exports png, svg and a multi page pdf", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/app?template=weekend-sale");
  await expect(page.getByLabel("Design title")).toHaveValue("Weekend sale");
  const w = Number(
    await page.getByLabel("Inspector").getByLabel("W", { exact: true }).inputValue(),
  );

  const png = await exportAs(page, "PNG", { size: "1x" });
  expect(png.name).toBe("Weekend sale.png");
  expect(png.bytes.readUInt32BE(16)).toBe(w);

  const svg = await exportAs(page, "SVG");
  const s = svg.bytes.toString("utf8");
  expect(s).toMatch(/^<svg xmlns/);
  expect(s).toContain("<text");
  expect(s).toContain("@font-face");

  await page.getByRole("button", { name: "Add page" }).click();
  const pdf = await exportAs(page, "PDF", { pages: "All 2" });
  expect(pdf.name).toBe("Weekend sale.pdf");
  const doc = await PDFDocument.load(pdf.bytes);
  expect(doc.getPageCount()).toBe(2);
  expect(doc.getPage(0).getWidth()).toBe(w);
  expect(pdfText(pdf.bytes).toLowerCase()).toContain("sale");

  const zip = await exportAs(page, "JPG");
  expect(zip.name).toBe("Weekend sale.zip");
  expect(zip.bytes.readUInt32LE(0)).toBe(0x04034b50);
  expect(errors).toEqual([]);
});

test("indian script templates export as vectors with their fonts", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/app?template=tiffin-menu");
  await expect(page.getByLabel("Design title")).toHaveValue("Tiffin menu");

  const svg = (await exportAs(page, "SVG")).bytes.toString("utf8");
  expect(svg).toContain(">காலை<");
  expect(svg).toContain('font-family:"Baloo Thambi 2"');
  expect(svg).toContain("unicode-range:U+0964-0965,U+0B82-0BFA");

  // text drawn as glyph outlines, so nothing on the page falls back to a raster image
  const pdf = await exportAs(page, "PDF");
  expect(pdf.bytes.toString("latin1")).not.toContain("/Subtype /Image");
  expect(errors).toEqual([]);
});
