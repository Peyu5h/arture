// ../../packages/templates/node_modules/.bin/tsx scripts/starters/share.mjs [baseURL] [id...]
// the picture shown where somebody shares the page of a template. needs the app running
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { FOUND } from "../../src/found/pages.ts";

const [base = "http://localhost:3000", ...ids] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  colorScheme: "light",
});
const shoot = async (href, path, title, line, picture) => {
  await page.goto(base + href);
  await page.evaluate(
    ([title, line, picture]) => {
      const mark = document.querySelector("header svg").outerHTML;
      document.querySelector("header").parentElement.innerHTML =
        `<div style="display:flex;gap:64px;width:1200px;height:630px;padding:72px 72px 0;overflow:hidden;background:#f4f3f0;color:#111">
          <div style="flex:1;display:flex;flex-direction:column;padding-bottom:64px">
            <div class="font-display" style="font-size:${picture ? 76 : 104}px;line-height:1">${title}</div>
            <div style="margin-top:24px;font-size:28px;line-height:1.35;color:#5b5a57">${line}</div>
            <div class="font-display" style="margin-top:auto;font-size:40px;display:flex;align-items:center;gap:14px">${mark}Arture</div>
          </div>
          ${picture ? `<img src="${picture}" style="width:470px;height:664px;object-fit:cover;object-position:top;box-shadow:0 0 0 1px #0002">` : ""}
        </div>`;
      const svg = document.querySelector("svg");
      svg.style.cssText = "height:34px;width:auto;color:#111";
      return Promise.all([...document.images].map((i) => i.decode()));
    },
    [title, line, picture],
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path, type: "jpeg", quality: 78 });
};
for (const { s, href, name } of FOUND) {
  if (ids.length && !ids.includes(s.id)) continue;
  mkdirSync(`public/share/${s.kind}`, { recursive: true });
  const picture = `/starters/${s.kind}/${s.id}.webp`;
  await shoot(href, `public/share/${s.kind}/${s.id}.jpg`, name, s.note, picture);
}
const line = "Documents, resumes, slides, pictures and video, made in the browser.";
if (!ids.length)
  await shoot(
    "/templates",
    "public/share/arture.jpg",
    "The creative suite that designs with you",
    line,
  );
await browser.close();
