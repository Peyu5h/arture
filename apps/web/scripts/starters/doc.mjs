// ../../packages/templates/node_modules/.bin/tsx scripts/starters/doc.mjs [baseURL] [id...]
// needs the app running
import { DOCS } from "../../../../packages/templates/src/starters/docs.ts";
import { base, shoot, wanted } from "./shoot.mjs";

const ids = wanted(DOCS.map((s) => s.id));
await shoot("doc", ids, {
  viewport: { width: 860, height: 1130 },
  width: 420,
  async shot(page, id) {
    const doc = `starter-${id}`;
    await page.addInitScript(
      ([doc, id]) => sessionStorage.setItem(`arture:first:${doc}`, id),
      [doc, id],
    );
    await page.goto(`${base}/app/w/${doc}`);
    await page.waitForFunction(
      () => document.querySelector(".doc-column [contenteditable]")?.childElementCount > 4,
    );
    await page.addStyleTag({
      content:
        "header,[data-chrome],.doc-outline{display:none!important}.doc-column{padding-top:2.5rem!important;zoom:1.05}*{caret-color:transparent!important}",
    });
    await page.waitForTimeout(700);
    return page.screenshot({ clip: { x: 0, y: 0, width: 860, height: 1130 } });
  },
});
