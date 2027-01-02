import { inflateSync } from "node:zlib";
import { expect, type Page } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";
import { PDFDict, PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { test } from "./settings-open";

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

// reads the invisible layer as a viewer would: codes in the AU fonts through their ToUnicode maps
async function pdfUnicode(bytes: Buffer) {
  const doc = await PDFDocument.load(bytes);
  const page = doc.getPage(0).node;
  const fonts = page.Resources()!.lookup(PDFName.of("Font"), PDFDict);
  const maps = new Map<string, Map<string, string>>();
  for (const [key, ref] of fonts.entries()) {
    const uni = doc.context.lookup(ref, PDFDict).lookup(PDFName.of("ToUnicode"));
    if (!(uni instanceof PDFRawStream)) continue;
    const m = new Map<string, string>();
    for (const [, code, hex] of inflateSync(uni.contents)
      .toString()
      .matchAll(/<(\w\w)> <((?:\w{4})+)>/g))
      m.set(code!.toLowerCase(), Buffer.from(hex!, "hex").swap16().toString("utf16le"));
    maps.set(key.asString(), m);
  }
  let out = "";
  for (const m of bytes.toString("latin1").matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
    let s = "";
    try {
      s = inflateSync(Buffer.from(m[1]!, "latin1")).toString("latin1");
    } catch {}
    let font: Map<string, string> | undefined;
    for (const t of s.matchAll(/(\/\S+) [\d.]+ Tf|<([0-9A-Fa-f]+)> Tj|ET/g)) {
      if (t[1]) font = maps.get(t[1]);
      else if (t[2])
        out += font
          ? t[2]
              .match(/../g)!
              .map((b) => font!.get(b.toLowerCase()) ?? "")
              .join("")
          : Buffer.from(t[2], "hex").toString("latin1");
      else out += "\n";
    }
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

  await page.getByRole("button", { name: "Add page", exact: true }).click();
  const pdf = await exportAs(page, "PDF", { pages: "All 2" });
  expect(pdf.name).toBe("Weekend sale.pdf");
  const doc = await PDFDocument.load(pdf.bytes);
  expect(doc.getPageCount()).toBe(2);
  // points on paper: 96 pixels are an inch, and an inch is 72 of them
  expect(doc.getPage(0).getWidth()).toBeCloseTo(w * 0.75);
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
  // and searchable in its own script, in reading order
  const text = (await pdfUnicode(pdf.bytes)).replace(/\s+/g, " ");
  expect(text).toContain("காலை டிஃபன்");
  expect(text).toMatch(/மசாலா தோசை[\s\S]*₹/);
  expect(errors).toEqual([]);
});

for (const [slug, words, family] of [
  ["year-of-the-goat", "羊年大吉", "Ma Shan Zheng"],
  ["jashn-e-azadi", "جشنِ آزادی مبارک", "Noto Nastaliq Urdu"],
  ["songkran-splash", "สุขสันต์วันสงกรานต์", "Mitr"],
] as const)
  test(`${family} keeps its letters in an svg and a pdf`, async ({ page }) => {
    await page.goto(`/app?template=${slug}`);
    await page.waitForURL(/\/app\/d\/.+/);
    const svg = (await exportAs(page, "SVG")).bytes.toString("utf8");
    const said = svg.replace(/<style>.*?<\/style>|<[^>]+>/gs, "");
    for (const word of words.split(" ")) expect(said.includes(word), word).toBe(true);
    expect(svg).toContain(`font-family:"${family}"`);
    await page.keyboard.press("Escape");
    const pdf = await exportAs(page, "PDF");
    expect(pdf.bytes.toString("latin1")).not.toContain("/Subtype /Image");
  });

test("a design exports as a presentation, a slide for every page", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/app?template=metrics-slide");
  await expect(page.getByLabel("Design title")).toHaveValue("Metrics slide");
  await page.getByRole("button", { name: "Add slide", exact: true }).click();

  const { name, bytes } = await exportAs(page, "PPTX");
  expect(name).toBe("Metrics slide.pptx");
  const zip = unzipSync(bytes);
  const slides = Object.keys(zip).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
  expect(slides).toHaveLength(2);
  expect(strFromU8(zip["ppt/presentation.xml"]!)).toContain('<p:sldSz cx="18288000"');
  // the words are text in their own typeface, and nothing had to become a picture
  const first = strFromU8(zip["ppt/slides/slide1.xml"]!);
  expect(first).toContain("<a:t>A year of shipping</a:t>");
  expect(first).toContain('<a:latin typeface="Syne');
  expect(first).not.toContain("<p:pic>");

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Export" })).toContainText(
    /Looks right with .*Syne.* installed/,
  );
  expect(errors).toEqual([]);
});
