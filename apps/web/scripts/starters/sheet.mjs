// ../../packages/templates/node_modules/.bin/tsx scripts/starters/sheet.mjs [baseURL] [id...]
// needs the app running
import { SHEETS } from "../../../../packages/templates/src/starters/sheets.ts";
import { base, shoot, wanted } from "./shoot.mjs";

const ids = wanted(SHEETS.map((s) => s.id));
await shoot("sheet", ids, {
  viewport: { width: 1040, height: 650 },
  width: 520,
  async shot(page, id) {
    const sheet = `starter-${id}`;
    await page.addInitScript(
      ([sheet, id]) => sessionStorage.setItem(`arture:first:${sheet}`, id),
      [sheet, id],
    );
    await page.goto(`${base}/app/x/${sheet}`);
    await page.getByLabel("All sheets").waitFor();
    await page.addStyleTag({
      content: "header,footer,nav,[data-chrome]{display:none!important}",
    });
    await page.waitForTimeout(1500);
    // the chosen cell is moved out of the way
    await page.mouse.click(840, 560);
    await page.waitForTimeout(200);
    return page.locator("canvas").first().screenshot();
  },
});
