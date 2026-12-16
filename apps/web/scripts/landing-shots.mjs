// real editor crops for the landing bento, light and dark, as webp at 2x
// node scripts/landing-shots.mjs [baseURL]; needs the app running
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = process.argv.slice(2).find((a) => a !== "--") ?? "http://localhost:3000";
const out = "public/landing/craft";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM_PATH || undefined,
});

async function webp(page, png) {
  const data = await page.evaluate(async (b64) => {
    const blob = await (await fetch(`data:image/png;base64,${b64}`)).blob();
    const bmp = await createImageBitmap(blob);
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    c.getContext("2d").drawImage(bmp, 0, 0);
    const outBlob = await c.convertToBlob({ type: "image/webp", quality: 0.86 });
    const buf = new Uint8Array(await outBlob.arrayBuffer());
    let s = "";
    for (const x of buf) s += String.fromCharCode(x);
    return btoa(s);
  }, png.toString("base64"));
  return Buffer.from(data, "base64");
}

for (const mode of ["light", "dark"]) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    colorScheme: mode,
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  // the app defaults to dark, so pick the mode the way a person would
  await page.addInitScript((m) => localStorage.setItem("theme", m), mode);
  const save = async (name, png) => {
    writeFileSync(`${out}/${name}-${mode}.webp`, await webp(page, png));
  };
  await page.goto(`${base}/app?template=${process.env.SHOT_TEMPLATE ?? "version-two"}`);
  await page.waitForURL(/\/app\/d\//);
  // the dev server's badge is not part of the product
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.getByText("Saved on this device").waitFor();
  await page.waitForTimeout(800);
  // the insert panel lists local motifs first; the shots are about the canvas
  await page.getByRole("button", { name: "Close panel" }).click();
  await page.waitForTimeout(300);
  const layers = page.getByRole("region", { name: "Layers" });
  const rows = layers.getByRole("listitem");

  // the whole editor with the headline selected
  await rows.nth(3).getByRole("button").first().click();
  await page.mouse.move(900, 860);
  await page.waitForTimeout(300);
  await save("editor", await page.screenshot());

  // brand, colours and fonts for the page
  await page.keyboard.press("Escape");
  // tall enough that the inspector does not scroll
  await page.setViewportSize({ width: 1440, height: 1400 });
  await page.getByLabel("Design canvas").click({ position: { x: 20, y: 20 } });
  await page.waitForTimeout(300);
  const brand = await page.getByRole("heading", { name: "Brand", exact: true }).boundingBox();
  const fonts = await page.getByRole("heading", { name: "Fonts", exact: true }).boundingBox();
  const side = await page.getByRole("complementary", { name: "Inspector" }).boundingBox();
  await save(
    "brand",
    await page.screenshot({
      clip: {
        x: side.x,
        y: brand.y - 14,
        width: side.width,
        height: fonts.y - 14 - (brand.y - 14),
      },
    }),
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(400);

  // layers: the badge and its label grouped, so the tree shows nesting; a row hovered
  await rows.nth(5).getByRole("button").first().click();
  await rows
    .nth(6)
    .getByRole("button")
    .first()
    .click({ modifiers: ["Shift"] });
  await page.getByLabel("Design canvas").focus();
  await page.keyboard.press("ControlOrMeta+g");
  await page.waitForTimeout(200);
  await rows.nth(1).hover();
  await page.waitForTimeout(200);
  const lb = await layers.boundingBox();
  const lastRow = await rows.last().boundingBox();
  await save(
    "layers",
    await page.screenshot({
      clip: { x: lb.x, y: lb.y, width: lb.width, height: lastRow.y + lastRow.height + 12 - lb.y },
    }),
  );

  // export options
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Export" });
  await dialog.waitFor();
  await page.waitForTimeout(250);
  const d = await dialog.boundingBox();
  await save(
    "export",
    await page.screenshot({
      clip: d,
    }),
  );
  await page.keyboard.press("Escape");

  // the command palette, with a layer selected so align and arrange are offered
  await rows.nth(3).getByRole("button").first().click();
  await page.getByLabel("Design canvas").focus();
  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("align");
  await page.waitForTimeout(250);
  const pal = await page.getByRole("dialog").boundingBox();
  await save(
    "palette",
    await page.screenshot({
      clip: pal,
    }),
  );
  await page.close();
}
await browser.close();
console.log(`wrote 10 shots to apps/web/${out}`);
