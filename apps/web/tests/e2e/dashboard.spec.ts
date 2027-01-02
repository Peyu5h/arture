import { TEMPLATES } from "@arture/templates";
import { expect } from "@playwright/test";
import { test } from "./settings-open";

test("create from a preset, rename, and see it in recent", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/app");
  await expect(page.locator("#recent")).toHaveCount(0);

  await page
    .getByRole("region", { name: "Start with a blank canvas" })
    .getByRole("button", { name: /Story/ })
    .click();
  await expect(page).toHaveURL(/\/app\/d\/[\w-]+$/);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const inspector = page.getByLabel("Inspector");
  await expect(inspector.getByLabel("H", { exact: true })).toHaveValue("1920");

  const title = page.getByLabel("Design title");
  await title.fill("Launch story");
  await title.press("Enter");
  await page.keyboard.press("t");
  const box = (await page.getByLabel("Design canvas").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 3);

  await page.getByRole("link", { name: "All designs" }).click();
  const recent = page.locator("#recent");
  const card = recent.getByRole("link", { name: /^Launch story 1080/ });
  await expect(card).toBeVisible();
  await expect(card.getByText("1080 × 1920")).toBeVisible();

  const actions = page.getByRole("button", { name: "Actions for Launch story", exact: true });
  await card.hover();
  await actions.click();
  await page.getByRole("menuitem", { name: "Star" }).click();
  await recent.getByRole("radio", { name: "Starred" }).click();
  await expect(card).toBeVisible();
  await recent.getByRole("radio", { name: "All" }).click();

  await card.hover();
  await actions.click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await expect(recent.getByRole("link", { name: /Launch story copy/ })).toBeVisible();

  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("launch story copy");
  // nothing typed goes to the button that had the focus, however early it was
  await expect(page.getByPlaceholder("A design of yours")).toHaveValue("launch story copy");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/app\/d\//);
  await expect(page.getByLabel("Design title")).toHaveValue("Launch story copy");
  await page.getByRole("link", { name: "All designs" }).click();

  await card.hover();
  await actions.click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  const dialog = page.getByRole("dialog", { name: 'Delete "Launch story"?' });
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(card).toBeVisible();
  await card.hover();
  await actions.click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText('Deleted "Launch story"')).toBeVisible();
  await expect(card).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("landing cta opens the app and a prompt link prefills", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Start designing" }).last().click();
  await expect(page).toHaveURL(/\/app$/);
  await page.goto("/app?prompt=Hiring%20banner");
  await expect(page.getByLabel("Describe what to make")).toHaveValue("Hiring banner");
  await expect(page).toHaveURL(/\/app$/);
});

test("what is asked for on the dashboard is made, once", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("list", { name: "Examples" }).getByText("Shoe launch").click();
  await expect(page.getByLabel("Describe what to make")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/app\/d\/[\w-]+$/);
  const dock = page.getByRole("region", { name: "Ask Arture" });
  await expect(dock.getByText("Saved example")).toBeVisible({ timeout: 25_000 });
  await expect(page.getByLabel("Design title")).toHaveValue("Shoe launch");
  await expect(dock.getByLabel("Message Arture")).toHaveValue("");
  await page.reload();
  await expect(dock.getByText("Saved example")).toHaveCount(1);
  await expect(dock.getByLabel("Stop")).toHaveCount(0);
});

test("a template opens as an editable design", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/app");
  const rail = page.getByRole("region", { name: "Templates" });
  await expect(rail.locator("img").first()).toBeVisible();
  await rail.getByRole("button", { name: "Business", exact: true }).click();
  await rail.getByRole("button", { name: /Quarterly review/ }).click();
  await expect(page).toHaveURL(/\/app\/d\/[\w-]+$/);
  await expect(page.getByLabel("Design title")).toHaveValue("Quarterly review");
  await expect(page.getByLabel("Inspector").getByLabel("W", { exact: true })).toHaveValue("1920");
  await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled();
  expect(errors).toEqual([]);
});

test("festival posters narrow down by day, country, language and style", async ({ page }) => {
  await page.goto("/app");
  const rail = page.getByRole("region", { name: "Templates" });
  await rail.getByRole("button", { name: "Festivals", exact: true }).click();
  await rail.getByLabel("Festival", { exact: true }).selectOption("Diwali");
  const diwali = TEMPLATES.filter((t) => t.wish?.day === "Diwali");
  await expect(rail.getByRole("listitem")).toHaveCount(diwali.length);
  await rail.getByLabel("Style").selectOption("Bold");
  const bold = diwali.filter((t) => t.look === "bold");
  await expect(rail.getByRole("listitem")).toHaveCount(bold.length);
  await expect(rail.getByRole("button", { name: /^Diwali written in lamps/ })).toBeVisible();
  // each list offers only what the others leave
  await expect(rail.getByLabel("Festival", { exact: true }).locator("option")).not.toHaveCount(4);
  await rail.getByRole("button", { name: "All", exact: true }).click();
  await expect(rail.getByLabel("Festival", { exact: true })).toHaveCount(0);
});

test("a landing template link opens that template once", async ({ page }) => {
  await page.goto("/app?template=weekend-sale");
  await expect(page).toHaveURL(/\/app\/d\/[\w-]+$/);
  await expect(page.getByLabel("Design title")).toHaveValue("Weekend sale");
  await page.goto("/app");
  await expect(page.locator("#recent").getByRole("link", { name: /^Weekend sale/ })).toHaveCount(1);
});

test("a finished deck opens with all its slides and notes, and comes back after a reload", async ({
  page,
}) => {
  await page.goto("/app");
  const rail = page.getByRole("region", { name: "Templates" });
  await rail.getByRole("button", { name: "Slides", exact: true }).click();
  await rail.getByRole("button", { name: "Lighthouse story Slides · 5 pages" }).click();
  await expect(page).toHaveURL(/\/app\/d\//);
  const slides = page.locator("[data-slide]");
  await expect(slides).toHaveCount(5);
  await expect(page.getByLabel(/notes/i).first()).not.toBeEmpty();
  await page.reload();
  await expect(slides).toHaveCount(5);
});

test("template filters narrow the rail", async ({ page }) => {
  await page.goto("/app");
  const rail = page.locator("#templates");
  await rail.getByRole("button", { name: "Elections" }).click();
  await expect(rail.getByRole("button", { name: /^Public meeting poster/ })).toBeVisible();
  await expect(rail.getByRole("button", { name: /^Summer menu/ })).toHaveCount(0);
  await rail.getByRole("button", { name: "Food" }).click();
  await expect(rail.getByRole("button", { name: /^Biryani menu/ })).toBeVisible();
});

test("importing an image opens it as a design, other kinds say so", async ({ page }) => {
  await page.goto("/app");
  const bytes = await page.evaluate(async () => {
    const c = new OffscreenCanvas(600, 300);
    const g = c.getContext("2d")!;
    g.fillStyle = "#00ff00";
    g.fillRect(0, 0, 600, 300);
    return [...new Uint8Array(await (await c.convertToBlob()).arrayBuffer())];
  });
  const input = page.getByLabel("Choose files to import");
  await input.setInputFiles({
    name: "brief.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF"),
  });
  await expect(page.getByText("PDF files cannot be opened yet")).toBeVisible();
  await input.setInputFiles({
    name: "green.png",
    mimeType: "image/png",
    buffer: Buffer.from(bytes),
  });
  await expect(page).toHaveURL(/\/app\/d\/[\w-]+$/);
  await expect(page.getByLabel("Design title")).toHaveValue("green");
  await expect(page.getByLabel("Inspector").getByLabel("W", { exact: true })).toHaveValue("600");
  await expect
    .poll(() =>
      page.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>("canvas[aria-label='Design canvas']")!;
        return [
          ...c
            .getContext("2d")!
            .getImageData(c.width / 2, c.height / 2, 1, 1)
            .data.slice(0, 3),
        ];
      }),
    )
    .toEqual([0, 255, 0]);
  // the card gets a real thumbnail without any edit
  await page.getByRole("link", { name: "All designs" }).click();
  await expect(page.locator("#recent img").first()).toHaveAttribute("src", /^data:image/);
});

test("settings change theme and mode", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("button", { name: "Account and appearance" }).click();
  await page.getByRole("menuitem", { name: "Settings" }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await page.getByRole("radio", { name: "Cobalt" }).check({ force: true });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "cobalt");
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "cobalt");
});
