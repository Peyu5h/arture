// ../../packages/templates/node_modules/.bin/tsx scripts/starters/photo.mjs [baseURL] [id...]
// needs the app running
import { readFileSync } from "node:fs";
import { PHOTOS } from "../../../../packages/templates/src/starters/photos.ts";
import { base, shoot, wanted } from "./shoot.mjs";

const ids = wanted(PHOTOS.map((s) => s.id));
await shoot("photo", ids, {
  viewport: { width: 1500, height: 1400 },
  width: 480,
  each: 2,
  async shot(page, id) {
    const photo = `starter-${id}`;
    await page.addInitScript(
      ([photo, id]) => sessionStorage.setItem(`arture:first:${photo}`, id),
      [photo, id],
    );
    await page.goto(`${base}/app/p/${photo}`);
    await page.getByLabel("Zoom in").waitFor();
    await page.waitForTimeout(1500);
    // the file itself, as it would be saved
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await page.getByRole("radio", { name: "PNG" }).click();
    const saved = page.waitForEvent("download", { timeout: 90_000 });
    await page.getByRole("button", { name: "Export PNG" }).click();
    return readFileSync(await (await saved).path());
  },
});
