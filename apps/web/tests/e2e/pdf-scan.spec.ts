import { expect, type Page, test } from "@playwright/test";
import { count, openPdf, sample, save, texts, thumb, upload } from "./pdf-kit";

const LINES = ["Minutes of the river club", "The harvest supper is on Friday", "Bring a lantern"];

// a photo of a page: words that are only px
async function scan(page: Page) {
  const data = await page.evaluate(async (lines) => {
    const canvas = new OffscreenCanvas(1240, 1754);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#f6f4ee";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#222";
    ctx.font = "42px serif";
    for (const [i, l] of lines.entries()) ctx.fillText(l, 130, 240 + i * 120);
    const blob = await canvas.convertToBlob({ type: "image/png" });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return btoa(bytes.reduce((s, b) => s + String.fromCharCode(b), ""));
  }, LINES);
  return { name: "minutes.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") };
}

test("a scan is read on the device, found, turned, and saved with its words", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/app");
  const asked: string[] = [];
  page.on("request", (r) => asked.push(new URL(r.url()).host));
  await openPdf(page, [await scan(page), upload("plain.pdf", await sample(["Real words"]))]);
  await count(page, "2 pages");
  await thumb(page, 1).click();
  await expect(page.getByText("This page is a scan")).toBeVisible();
  await page.getByRole("button", { name: "Read its words" }).click();
  // the other page has words of its own
  await page.getByRole("button", { name: "Read 1 page" }).click();
  await expect(page.getByText(/^1[1-5] words can be found now/)).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText("This page is a scan")).toHaveCount(0);
  const find = async () => {
    await page.keyboard.press("Control+f");
    await page.getByRole("searchbox", { name: "Find in the file" }).fill("harvest supper");
    await expect(page.getByText("1 of 1", { exact: true })).toBeVisible();
  };
  await find();
  await page.getByLabel("Pages of the file").focus();
  await page.keyboard.press("Control+]");
  await find();
  const said = (await texts((await save(page)).bytes)).join(" ");
  for (const line of LINES) expect(said.replace(/\s+/g, " ")).toContain(line);
  await page.reload();
  await count(page, "2 pages");
  await find();
  expect(new Set(asked).size).toBe(1);
});
