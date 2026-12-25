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
  await page.goto(`${base}/app?template=jazz-session`);
  await page.waitForURL(/\/app\/d\//);
  // the dev server's badge is not part of the product
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.getByText("Saved on this device").waitFor();
  await page.waitForTimeout(800);
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  await page.getByRole("button", { name: "Settings and layers" }).click();

  // brand, colours and fonts for the page
  await page.waitForTimeout(300);
  const side = await inspector.boundingBox();
  const brand = await page.getByRole("heading", { name: "Brand", exact: true }).boundingBox();
  const fonts = await page.getByRole("heading", { name: "Fonts", exact: true }).boundingBox();
  const clip = { x: side.x + 1, width: side.width - 1 };
  await save(
    "brand",
    await page.screenshot({ clip: { ...clip, y: brand.y - 14, height: fonts.y - brand.y } }),
  );

  // layers: the shapes of the bass in one group, open, with a row hovered
  await inspector.getByText("Layers", { exact: true }).click();
  const layers = page.getByRole("region", { name: "Layers" });
  const row = (name) => layers.getByRole("listitem").filter({ hasText: name }).last();
  const press = (name, more) => row(name).getByRole("button").first().click(more);
  await press("Vermilion double bass");
  for (const name of ["fingerboard", "sound hole", "bridge", "Tailpiece", "gold strings"])
    await press(name, { modifiers: ["Shift"] });
  await page.getByLabel("Design canvas").focus();
  await page.keyboard.press("ControlOrMeta+g");
  await page.waitForTimeout(200);
  const group = layers.getByRole("listitem").filter({ hasText: "Group" }).first();
  await group.getByRole("button", { name: "Group", exact: true }).dblclick();
  await page.keyboard.type("Double bass");
  await page.keyboard.press("Enter");
  await row("Carved sound hole").hover();
  await page.waitForTimeout(200);
  const lb = await layers.boundingBox();
  const lastRow = await layers.getByRole("listitem").last().boundingBox();
  await save(
    "layers",
    await page.screenshot({
      clip: { ...clip, y: lb.y, height: lastRow.y + lastRow.height + 10 - lb.y },
    }),
  );

  // the whole editor with the headline selected, and the canvas alone for phones
  await press("Venue");
  await page.mouse.move(700, 880);
  await page.waitForTimeout(300);
  await save("editor", await page.screenshot());
  await save("canvas", await page.screenshot({ clip: { x: 413, y: 48, width: 764, height: 830 } }));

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
  await press("Venue");
  await page.getByLabel("Design canvas").focus();
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByPlaceholder("Search actions").fill("align");
  await page.getByRole("option", { name: "Align bottom" }).waitFor();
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
console.log(`wrote 12 shots to apps/web/${out}`);
