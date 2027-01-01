// ../../packages/templates/node_modules/.bin/tsx scripts/starters/pdf.mjs - [id...]
// draws the files with the same pdf.js the editor has; nothing else has to run
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { made } from "../../../../packages/pdf/src/writer.ts";
import { FILES } from "../../src/pdf/starters/index.ts";
import { shoot, wanted } from "./shoot.mjs";

const pdfjs = join(dirname(createRequire(import.meta.url).resolve("pdfjs-dist")), "..");
const HOST = "http://pdf.local/";
const TYPES = { mjs: "text/javascript", html: "text/html", wasm: "application/wasm" };

await shoot("pdf", wanted(Object.keys(FILES)), {
  viewport: { width: 900, height: 1200 },
  width: 420,
  async shot(page, id) {
    const bytes = Buffer.from(await made(FILES[id]));
    await page.route(`${HOST}**`, (route) => {
      const path = new URL(route.request().url()).pathname.slice(1);
      const body =
        path === "index.html"
          ? "<canvas></canvas>"
          : path === "file"
            ? bytes
            : readFileSync(join(pdfjs, path));
      return route.fulfill({
        body,
        contentType: TYPES[path.split(".").pop()] ?? "application/pdf",
      });
    });
    await page.goto(`${HOST}index.html`);
    await page.evaluate(async (host) => {
      const js = await import(`${host}build/pdf.min.mjs`);
      js.GlobalWorkerOptions.workerSrc = `${host}build/pdf.worker.min.mjs`;
      const doc = await js.getDocument({
        url: `${host}file`,
        standardFontDataUrl: `${host}standard_fonts/`,
      }).promise;
      const sheet = await doc.getPage(1);
      const canvas = document.querySelector("canvas");
      const viewport = sheet.getViewport({ scale: 1.4 });
      [canvas.width, canvas.height] = [viewport.width, viewport.height];
      await sheet.render({ canvas, viewport }).promise;
    }, HOST);
    return page.locator("canvas").screenshot();
  },
});
