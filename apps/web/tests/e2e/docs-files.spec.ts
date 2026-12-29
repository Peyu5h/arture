import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { strFromU8, unzipSync } from "fflate";

const text = (page: Page) => page.getByRole("textbox", { name: "Document text" });
const title = (page: Page) => page.getByRole("textbox", { name: "Document title" });

const WORD = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MD = `# The garden plan

Some **bold** words and [a link](https://example.com).

- dig
- plant

- [x] seeds
- [ ] water

> [!TIP]
> Early is best

| Month | Task |
| ----- | ---- |
| May   | Sow  |
`;

// a file handed to the dashboard opens as a document
async function bring(page: Page, file: { name: string; mimeType: string; buffer: Buffer }) {
  await page.goto("/app");
  await page.getByLabel("Import").setInputFiles(file);
  await page.waitForURL("**/app/w/**");
}

async function save(page: Page, kind: string) {
  await page.getByRole("button", { name: "Export" }).click();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("menuitem", { name: kind }).click(),
  ]);
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) };
}

const outline = (page: Page) =>
  text(page).evaluate((el) =>
    [...el.querySelectorAll("p, th, td, a, strong, input, [data-callout]")].map((e) =>
      e instanceof HTMLInputElement ? `box ${e.checked}` : `${e.tagName} ${e.textContent}`,
    ),
  );

test("a document goes out to word and markdown and comes back the same", async ({ page }) => {
  await bring(page, { name: "plan.md", mimeType: "text/markdown", buffer: Buffer.from(MD) });
  await expect(title(page)).toHaveValue("The garden plan");
  await expect(text(page).locator("td").first()).toHaveText("May");
  const before = await outline(page);

  const md = await save(page, "Markdown");
  expect(md.name).toBe("The garden plan.md");
  expect(md.bytes.toString()).toBe(MD);

  const word = await save(page, "Word");
  expect(word.name).toBe("The garden plan.docx");
  const xml = strFromU8(unzipSync(new Uint8Array(word.bytes))["word/document.xml"]!);
  expect(xml).toContain("The garden plan");
  await bring(page, {
    name: word.name,
    mimeType: WORD,
    buffer: word.bytes,
  });
  await expect(title(page)).toHaveValue("The garden plan");
  await expect(text(page).locator("td").first()).toHaveText("May");
  expect(await outline(page)).toEqual(before);
});

test("word keeps the side a line stands on, and the colour of its words", async ({ page }) => {
  const md = Buffer.from('Plain\n\nIn the <span data-ink="blue">middle</span>\n');
  await bring(page, { name: "side.md", mimeType: "text/markdown", buffer: md });
  await text(page).getByText("middle").click();
  await page.keyboard.press("ControlOrMeta+Shift+e");
  await expect(text(page).locator("p").nth(1)).toHaveCSS("text-align", "center");
  const word = await save(page, "Word");
  const xml = strFromU8(unzipSync(new Uint8Array(word.bytes))["word/document.xml"]!);
  expect(xml).toContain('<w:color w:val="1F5FA8"/>');
  await bring(page, { name: word.name, mimeType: WORD, buffer: word.bytes });
  await expect(text(page).locator("p").nth(1)).toHaveText("In the middle");
  await expect(text(page).locator("p").nth(1)).toHaveCSS("text-align", "center");
  await expect(text(page).locator("p").first()).toHaveCSS("text-align", "start");
});

// a green field, drawn in the page
const field = async (page: Page, w: number, h: number) => ({
  name: "field.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    await page.evaluate(
      ([w, h]) => {
        const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#7a8f6a";
        ctx.fillRect(0, 0, w!, h!);
        return c.toDataURL("image/png").split(",")[1]!;
      },
      [w, h],
    ),
    "base64",
  ),
});

test("word keeps the width of a picture and the cover", async ({ page }) => {
  await bring(page, { name: "plan.md", mimeType: "text/markdown", buffer: Buffer.from(MD) });
  page.on("filechooser", () => {});
  const choose = async (open: () => Promise<void>, w: number, h: number) => {
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), open()]);
    await chooser.setFiles(await field(page, w, h));
  };
  const menu = async (item: string) => {
    await page.getByRole("button", { name: "Page menu" }).click();
    await page.getByRole("menuitem", { name: item }).click();
  };
  await choose(() => menu("Add cover"), 1600, 900);
  await expect(page.locator(".doc-cover img")).toBeVisible();
  await text(page).locator("p").first().click();
  await page.keyboard.press("End");
  await page.keyboard.type(" /picture");
  await choose(() => page.keyboard.press("Enter"), 800, 400);
  const picture = text(page).locator("figure img");
  await expect(picture).toHaveJSProperty("naturalWidth", 800);
  await picture.click();
  await page.getByRole("button", { name: "Half" }).click();
  const word = await save(page, "Word");

  await bring(page, { name: word.name, mimeType: WORD, buffer: word.bytes });
  await expect(page.locator(".doc-cover img")).toBeVisible();
  await expect(picture).toHaveCount(1);
  const share = await picture.evaluate(
    (el) =>
      el.getBoundingClientRect().width / el.closest(".doc-body")!.getBoundingClientRect().width,
  );
  expect(share).toBeCloseTo(0.5, 1);
  await expect(picture).toHaveAttribute("alt", "field");
});

test("on paper there is only the document", async ({ page }) => {
  await bring(page, { name: "plan.md", mimeType: "text/markdown", buffer: Buffer.from(MD) });
  await expect(text(page).locator("td").first()).toHaveText("May");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("header")).toBeHidden();
  await expect(page.getByRole("heading", { name: "The garden plan" })).toBeVisible();
  await expect(text(page).locator("td").first()).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
    "rgb(255, 255, 255)",
  );
});

test("a design stands in a document and follows its changes", async ({ page, context }) => {
  await page.goto("/app?template=quote-card");
  await page.waitForURL("**/app/d/**");
  const design = page.url();
  const thumb = () =>
    page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("arture:thumb:")));
  await expect.poll(thumb, { timeout: 20_000 }).toBe(true);

  await page.goto(`/app/w/e2e-${Date.now()}`);
  await text(page).locator("p").first().click();
  await page.keyboard.type("/design");
  await page.keyboard.press("Enter");
  await page.getByRole("dialog").getByRole("listitem").getByRole("button").first().click();
  const picture = text(page).locator("figure[data-design] img");
  await expect(picture).toHaveAttribute("src", /^blob:/, { timeout: 20_000 });
  const drawn = await picture.getAttribute("src");

  const [tab] = await Promise.all([
    context.waitForEvent("page"),
    text(page)
      .getByRole("link", { name: /^Open the design/ })
      .click(),
  ]);
  await tab.waitForURL(design);
  await tab.getByLabel("Design canvas").waitFor();
  await expect(async () => {
    await tab.keyboard.press("ControlOrMeta+a");
    await tab.keyboard.press("Delete");
    await expect(tab.getByRole("button", { name: "Undo" })).toBeEnabled({ timeout: 500 });
  }).toPass();
  await expect(picture).not.toHaveAttribute("src", drawn!, { timeout: 20_000 });
  await expect(picture).toHaveAttribute("src", /^blob:/, { timeout: 20_000 });
});

test("the dashboard starts a document and lists it by its name", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("tab", { name: "Doc" }).click();
  await page.getByRole("button", { name: /^Blank page/ }).click();
  await page.waitForURL("**/app/w/**");
  await expect(text(page)).toBeVisible();
  await title(page).fill("Letter to the team");
  await title(page).press("Enter");
  await page.keyboard.type("Hello");
  await page.waitForTimeout(1500);
  await page.getByRole("link", { name: "All designs" }).click();
  const card = page.locator("#recent").getByRole("link", { name: /^Letter to the team/ });
  await expect(card).toContainText("Document");
  await expect(card.locator("img")).toHaveAttribute("src", /^data:image/);
  await card.click();
  await expect(text(page)).toHaveText("Hello");
});
