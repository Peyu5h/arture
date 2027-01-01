import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const text = (page: Page) => page.getByRole("textbox", { name: "Document text" });
const title = (page: Page) => page.getByRole("textbox", { name: "Document title" });
const saved = (page: Page) => expect(page.getByTitle("Saved on this device")).toBeVisible();
const words = (page: Page, tag: string) => text(page).locator(tag).allInnerTexts();

async function open(page: Page, first = "") {
  await page.goto(`/app/w/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await saved(page);
  await text(page).locator("p").first().click();
  if (first) await page.keyboard.type(first);
}

// a picture drawn in the page, so nothing has to be kept next to the tests
async function photo(page: Page) {
  const data = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 800;
    c.height = 400;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#7a8f6a";
    ctx.fillRect(0, 0, 800, 400);
    return c.toDataURL("image/png").split(",")[1]!;
  });
  return { name: "field.png", mimeType: "image/png", buffer: Buffer.from(data, "base64") };
}

test("markdown becomes blocks while typing, and a reload keeps them", async ({ page }) => {
  await open(page);
  await title(page).fill("Trip notes");
  await title(page).press("Enter");
  await page.keyboard.type("# Before\nPack **light** and `early`.\n- shoes\nmap\n\n[] book\n");
  await page.keyboard.press("Enter");
  await page.keyboard.type("> Go slow\n\n---After the line\n```js\nconst a = 1;");
  const check = async () => {
    await expect(text(page).locator("h1")).toHaveText("Before");
    await expect(text(page).locator("strong")).toHaveText("light");
    expect(await words(page, "ul:not([data-type]) > li")).toEqual(["shoes", "map"]);
    await expect(text(page).getByRole("checkbox")).toHaveCount(1);
    await expect(text(page).locator("blockquote")).toHaveText("Go slow");
    await expect(text(page).locator("hr + p")).toHaveText("After the line");
    await expect(page.getByLabel("Code language")).toHaveValue("javascript");
    await expect(text(page).locator("pre .hljs-keyword")).toHaveText("const");
  };
  await check();
  await page.waitForTimeout(400);
  await page.reload();
  await expect(title(page)).toHaveValue("Trip notes");
  await check();
});

test("the slash menu finds a block and the keys choose it", async ({ page }) => {
  await open(page, "/");
  const list = page.getByRole("listbox", { name: "Blocks" });
  await expect(list.getByRole("option")).toHaveCount(22);
  await page.keyboard.type("head");
  await expect(list.getByRole("option")).toHaveCount(3);
  await page.keyboard.press("ArrowDown");
  await expect(list.getByRole("option", { selected: true })).toContainText("Heading 2");
  await page.keyboard.press("Enter");
  await expect(list).toHaveCount(0);
  await page.keyboard.type("Costs");
  await expect(text(page).locator("h2")).toHaveText("Costs");

  await page.keyboard.press("Enter");
  await page.keyboard.type("half a / b /zz");
  await expect(page.getByText("No block called that")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await expect(text(page).locator("p").last()).toHaveText("half a / b /zz");
});

test("a toggle hides what is under it, and finding opens it again", async ({ page }) => {
  await open(page, ">> Packing");
  await page.keyboard.press("Enter");
  await page.keyboard.type("woollen socks");
  const toggle = text(page).locator(".doc-toggle");
  const inside = toggle.getByText("woollen socks");
  await expect(inside).toBeVisible();
  await toggle.getByRole("button", { name: "Packing" }).click();
  await expect(inside).toBeHidden();
  // a shut toggle grows a neighbour rather than text nobody sees
  await toggle.getByText("Packing").click();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Tickets");
  await expect(toggle).toHaveCount(2);
  await page.waitForTimeout(400);
  await page.reload();
  await expect(toggle).toHaveCount(2);
  await expect(inside).toBeHidden();
  await page.keyboard.press("ControlOrMeta+f");
  await page.keyboard.type("woollen");
  await expect(inside).toBeVisible();
  // at the start of the line it becomes plain text again, with all it held
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Home");
  await page.keyboard.press("Backspace");
  await expect(toggle).toHaveCount(1);
  expect(await words(page, "p")).toEqual(["Packing", "woollen socks", "Tickets"]);
});

test("a table grows, shrinks and takes a header", async ({ page }) => {
  await open(page, "/table");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Item");
  await page.keyboard.press("Tab");
  await page.keyboard.type("Cost");
  const cells = (tag: string) => text(page).locator(`tr:first-child ${tag}`);
  await expect(cells("th")).toHaveCount(3);
  const act = async (grip: string, item: string) => {
    await page.getByRole("button", { name: `Change this ${grip}` }).click();
    await page.getByRole("menuitem", { name: item }).click();
  };
  await act("column", "Insert column right");
  await expect(cells("th")).toHaveCount(4);
  await act("row", "Insert row below");
  await expect(text(page).locator("tr")).toHaveCount(4);
  await act("row", "Header row");
  await expect(cells("td")).toHaveCount(4);
  await act("column", "Delete column");
  expect(await cells("td").allTextContents()).toEqual(["Item", "", ""]);
  // tab in the last cell adds a row
  await text(page).locator("td").last().click();
  await page.keyboard.press("Tab");
  await expect(text(page).locator("tr")).toHaveCount(5);
});

test("a picture takes a caption and a width, and is there after a reload", async ({ page }) => {
  // catching the file window has to be on before a key can open it
  page.on("filechooser", () => {});
  await open(page, "/picture");
  const file = await photo(page);
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.keyboard.press("Enter"),
  ]);
  await chooser.setFiles(file);
  const image = text(page).locator("figure img");
  await expect(image).toHaveJSProperty("naturalWidth", 800);
  await image.click();
  const full = (await image.boundingBox())!.width;
  await page.getByRole("button", { name: "Half" }).click();
  await expect.poll(async () => (await image.boundingBox())!.width / full).toBeCloseTo(0.5, 1);
  await page.getByRole("button", { name: "Describe" }).click();
  await page.getByLabel("For people who cannot see the picture").fill("A green field");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await text(page).locator("figcaption").click();
  await page.keyboard.type("The field in May");
  await page.waitForTimeout(400);
  await page.reload();
  await expect(image).toHaveJSProperty("naturalWidth", 800);
  await expect(image).toHaveAttribute("alt", "A green field");
  await expect(text(page).locator("figcaption")).toHaveText("The field in May");
  // the document holds a name for the file, never the file
  expect(await text(page).innerHTML()).not.toContain("data:image");
});

test("blocks move by their handle, and undo puts them back", async ({ page }) => {
  await open(page, "One\nTwo\nThree");
  const p = text(page).locator("p");
  const grip = page.getByRole("button", { name: "Move or change this block" });
  await p.nth(2).hover();
  await grip.hover();
  await page.mouse.down();
  const top = (await p.first().boundingBox())!;
  await page.mouse.move(top.x + 80, top.y + 40, { steps: 4 });
  await page.mouse.move(top.x + 80, top.y + 3, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => words(page, "p")).toEqual(["Three", "One", "Two"]);
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(() => words(page, "p")).toEqual(["One", "Two", "Three"]);

  await p.nth(1).hover();
  await grip.click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await expect.poll(() => words(page, "p")).toEqual(["One", "Two", "Two", "Three"]);
  await p.first().hover();
  await grip.click();
  await page.getByRole("menuitem", { name: "Heading 2" }).click();
  await expect(text(page).locator("h2")).toHaveText("One");
  await text(page).locator("h2").hover();
  await grip.click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect.poll(() => words(page, "h2, p")).toEqual(["Two", "Two", "Three"]);
});

test("the bar over a selection sets marks, a link and the kind of block", async ({ page }) => {
  await open(page, "Read the guide first");
  await text(page)
    .locator("p")
    .dblclick({ position: { x: 90, y: 12 } });
  const bar = page.getByRole("toolbar", { name: "Selected text" });
  await bar.getByRole("button", { name: "Bold" }).click();
  await expect(bar.getByRole("button", { name: "Bold" })).toHaveAttribute("aria-pressed", "true");
  const marked = (await text(page).locator("strong").textContent())!;
  await page.keyboard.press("ControlOrMeta+k");
  await page.getByLabel("Link address").fill("example.com/guide");
  await page.keyboard.press("Enter");
  await expect(text(page).getByRole("link", { name: marked })).toHaveAttribute(
    "href",
    "https://example.com/guide",
  );
  await bar.getByRole("button", { name: /^Turn into/ }).click();
  await page.getByRole("menuitem", { name: "Quote" }).click();
  await expect(text(page).locator("blockquote")).toHaveText("Read the guide first");
});

test("find counts the matches and walks through them", async ({ page }) => {
  await open(page, "A tree and a Tree and no more");
  await page.keyboard.press("ControlOrMeta+f");
  await page.getByLabel("Find in this document").last().fill("tree");
  const count = page.getByRole("search").getByRole("status");
  await expect(count).toHaveText("1 of 2");
  await page.keyboard.press("Enter");
  await expect(count).toHaveText("2 of 2");
  await page.keyboard.press("Escape");
  await page.keyboard.type("bush");
  await expect(text(page)).toHaveText("A tree and a bush and no more");
});

test("replace changes one match or all of them, and one undo brings them back", async ({
  page,
}) => {
  await open(page, "A tree, a treehouse and one tree");
  await page.keyboard.press("ControlOrMeta+Alt+f");
  await page.getByLabel("Find in this document").last().fill("tree");
  const bar = page.getByRole("search");
  await bar.getByLabel("Replace with").fill("tree top");
  await bar.getByLabel("Replace with").press("Enter");
  await expect(text(page)).toHaveText("A tree top, a treehouse and one tree");
  await expect(bar.getByRole("status")).toHaveText("2 of 3");
  await bar.getByLabel("Replace with").fill("bush");
  await bar.getByRole("button", { name: "All" }).click();
  await expect(text(page)).toHaveText("A bush top, a bushhouse and one bush");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(text(page)).toHaveText("A tree top, a treehouse and one tree");
});

test("words take a colour and lines a side, and keep them", async ({ page }) => {
  await open(page, "Blue words");
  await page.keyboard.press("ControlOrMeta+a");
  const bar = page.getByRole("toolbar", { name: "Selected text" });
  await bar.getByRole("button", { name: "Text colour" }).click();
  await page.getByRole("menuitem", { name: "Blue" }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await bar.getByRole("button", { name: "Alignment" }).click();
  await page.getByRole("menuitem", { name: "Centre" }).click();
  const check = async () => {
    await expect(text(page).locator("[data-ink=blue]")).toHaveText("Blue words");
    await expect(text(page).locator("p")).toHaveCSS("text-align", "center");
  };
  await check();
  await page.waitForTimeout(400);
  await page.reload();
  await check();
});

test("a starting point fills the page and one undo empties it", async ({ page }) => {
  await open(page);
  await title(page).click();
  const start = page.getByRole("region", { name: "Start from" });
  await start.getByRole("button", { name: /^Meeting notes/ }).click();
  await expect(text(page).locator("h2").first()).toBeVisible();
  await expect(title(page)).not.toHaveValue("");
  await expect(page.getByRole("navigation", { name: "Outline" })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(text(page)).toHaveText("");
});

test("on a phone the tools sit in a bar at the bottom", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 780 }, hasTouch: true });
  await open(page, "Words");
  const bar = page.getByRole("toolbar", { name: "Writing tools" });
  await bar.getByRole("button", { name: "Add a block" }).tap();
  await page.getByRole("option", { name: "Callout" }).tap();
  await page.keyboard.type("Mind this");
  await expect(text(page).locator("[data-callout]")).toHaveText("Mind this");
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(wide).toBeLessThanOrEqual(390);
  await bar.getByRole("button", { name: "Hide the keyboard" }).tap();
  await expect(bar).toHaveCount(0);
  await page.close();
});

for (const scheme of ["light", "dark"] as const)
  test(`the page has no accessibility failures in ${scheme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), scheme);
    await open(page);
    await title(page).click();
    // shown by the pointer above it; half faded in is no state to judge
    await expect(page.locator(".doc-add-cover")).toHaveCSS("opacity", "1");
    const look = async () => {
      // the name in the header fades in when the page scrolls
      await page.evaluate(() =>
        Promise.all(
          document.getAnimations().flatMap((a) => (a instanceof CSSTransition ? a.finished : [])),
        ),
      );
      const axe = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
      return (await axe.analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`);
    };
    expect(await look()).toEqual([]);
    await page.getByRole("button", { name: /^Project brief/ }).click();
    await text(page).locator("td").first().click();
    await expect(page.getByRole("button", { name: "Change this row" })).toBeVisible();
    expect(await look()).toEqual([]);
    await text(page).locator("p").first().dblclick();
    await expect(page.getByRole("toolbar", { name: "Selected text" })).toBeVisible();
    expect(await look()).toEqual([]);
    await page.keyboard.press("End");
    await page.keyboard.type(" /");
    await expect(page.getByRole("listbox", { name: "Blocks" })).toBeVisible();
    expect(await look()).toEqual([]);
  });
