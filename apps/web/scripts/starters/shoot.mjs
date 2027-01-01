// small pictures of the files of the library, taken of the files themselves
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

// the browser makes the webp, so nothing else is needed
const small = (page, png, width) =>
  page.evaluate(
    async ([png, width]) => {
      const blob = await (await fetch(`data:image/png;base64,${png}`)).blob();
      const shot = await createImageBitmap(blob);
      const c = new OffscreenCanvas(width, Math.round((shot.height * width) / shot.width));
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(shot, 0, 0, c.width, c.height);
      const webp = await c.convertToBlob({ type: "image/webp", quality: 0.82 });
      const bytes = new Uint8Array(await webp.arrayBuffer());
      let s = "";
      for (const b of bytes) s += String.fromCharCode(b);
      return btoa(s);
    },
    [png.toString("base64"), width],
  );

// shot(page, id) opens one and answers with a png of it
export async function shoot(kind, ids, { viewport, width, shot, each = 4 }) {
  const out = `public/starters/${kind}`;
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const left = [...ids];
  const work = async () => {
    for (let id = left.shift(); id; id = left.shift()) {
      const context = await browser.newContext({ viewport, colorScheme: "light" });
      await context.addInitScript(() => localStorage.setItem("theme", "light"));
      const page = await context.newPage();
      const png = await shot(page, id);
      await page.goto("about:blank");
      writeFileSync(`${out}/${id}.webp`, Buffer.from(await small(page, png, width), "base64"));
      await context.close();
    }
  };
  await Promise.all(Array.from({ length: each }, work));
  await browser.close();
  console.log(`${kind}: ${ids.length} pictures`);
}
// which ones: those named after the address, or all of a kind
export const wanted = (all) => {
  const named = process.argv.slice(3);
  return named.length ? named : all;
};
export const base = process.argv[2] ?? "http://localhost:3000";
