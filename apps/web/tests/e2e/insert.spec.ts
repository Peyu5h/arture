import { expect, type Page } from "@playwright/test";
import { showLayers, test } from "./settings-open";

// the model and the photo sources never run here: their answers are canned
const open = async (page: Page, tab: string) => {
  await page.goto(`/app/d/e2e-search-${tab}-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  // the editor opens on elements, and a second click would close it
  await page.getByRole("button", { name: tab, exact: true }).click();
};

test("an idea adds related elements below the matches without moving them", async ({ page }) => {
  let answer = () => {};
  const asked = new Promise<void>((r) => {
    answer = r;
  });
  await page.route("**/api/library/related**", async (route) => {
    await asked;
    await route.fulfill({
      json: { ok: true, ideas: [["wine glass", 0.5]], shapes: [["wave lines", 0.4]] },
    });
  });
  await open(page, "Elements");
  await page.getByLabel("Search elements").fill("heart");
  const first = page.getByRole("button", { name: "Add heart", exact: true }).first();
  await expect(page.getByRole("heading", { name: "Best matches" })).toBeVisible();
  const before = await first.boundingBox();
  answer();
  const panel = page.getByRole("region", { name: "Insert" });
  await expect(panel.locator('[aria-busy="false"]')).toBeVisible();
  expect(await first.boundingBox()).toEqual(before);

  await page.getByLabel("Search elements").fill("romantic dinner");
  await expect(page.getByRole("button", { name: "Add wave lines" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add wine glass" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Add wave lines" }).click();
  await expect(
    page.getByRole("complementary", { name: "Inspector" }).getByRole("heading", {
      name: "Wave lines",
    }),
  ).toBeVisible();
});

test("search works by name when the server has no model", async ({ page }) => {
  await page.route("**/api/library/related**", (route) =>
    route.fulfill({ json: { ok: false, error: "no embedding key" } }),
  );
  await open(page, "Icons");
  await page.getByLabel("Search icons").fill("launch");
  await expect(page.getByRole("button", { name: /^Add rocket/ }).first()).toBeVisible();
  await page.getByLabel("Search icons").fill("qqqq");
  await expect(page.getByText("Nothing for “qqqq”")).toBeVisible();
});

test("drawings land where they belong: a corner in the corner, a scene behind it", async ({
  page,
}) => {
  await page.route("**/api/library/related**", (route) =>
    route.fulfill({ json: { ok: false, error: "no embedding key" } }),
  );
  await open(page, "Elements");
  const corners = page.getByRole("region", { name: "Corners", exact: true });
  await corners.getByRole("button", { name: "Add leafy corner" }).click();
  const inspector = page.getByRole("complementary", { name: "Inspector" });
  await expect(inspector.getByRole("heading", { name: "Leafy corner" })).toBeVisible();
  await expect(inspector.getByLabel("X", { exact: true })).toHaveValue("0");
  await expect(inspector.getByLabel("Y", { exact: true })).toHaveValue("0");

  await page.getByLabel("Search elements").fill("sunset background");
  await page.getByRole("button", { name: "Add sunset sea" }).first().click();
  await expect(inspector.getByRole("heading", { name: "Sunset sea" })).toBeVisible();
  await showLayers(page);
  // listed from the front to the back
  const layers = page.getByRole("region", { name: "Layers" }).getByRole("listitem");
  await expect(layers).toHaveText([/Leafy corner/, /Sunset sea/]);
});

test("templates answer words, slips, colours and meaning", async ({ page }) => {
  await page.route("**/api/library/related**", (route) =>
    route.fulfill({
      json: { ok: true, ideas: [], shapes: [], templates: [["retreat-schedule", 0.4]] },
    }),
  );
  await open(page, "Design");
  const panel = page.getByRole("region", { name: "Insert" });
  const first = panel.getByRole("listitem").first();
  const field = page.getByLabel("Search templates");
  await field.fill("brithday invte");
  await expect(panel.getByRole("heading", { name: "Best matches" })).toBeVisible();
  await expect(first).toContainText(/birthday|dinosaur/i);
  await field.fill("unwinding");
  await expect(first).toContainText("Retreat schedule");
  await field.fill("poster");
  await page.getByLabel("Template colour").selectOption("red");
  await expect(first.getByRole("link")).toHaveAttribute("href", /template=/);
  const reds = await panel.getByRole("listitem").count();
  await page.getByLabel("Template colour").selectOption("");
  await expect.poll(() => panel.getByRole("listitem").count()).toBeGreaterThan(reds);
});

test("photos drop broken thumbnails and ask for a shape", async ({ page }) => {
  const photo = (id: string, thumb: string) => ({
    id,
    provider: "pexels",
    w: 400,
    h: 300,
    thumb,
    full: thumb,
    alt: "a lake",
    author: `Author ${id}`,
    authorUrl: "https://www.pexels.com/@a",
  });
  const asked: string[] = [];
  await page.route("**/api/photos?**", (route) => {
    const url = new URL(route.request().url());
    asked.push(url.search);
    const photos =
      url.searchParams.get("page") === "1"
        ? [photo("1", "http://localhost/ok.svg"), photo("2", "http://localhost/broken.jpg")]
        : [];
    return route.fulfill({ json: { ok: true, photos, errors: [], missing: [] } });
  });
  await page.route("http://localhost/ok.svg", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"/>',
    }),
  );
  await page.route("http://localhost/broken.jpg", (route) => route.fulfill({ status: 404 }));
  await open(page, "Photos");
  await expect(page.getByText("Picked for today")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add photo by Author 1" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add photo by Author 2" })).toHaveCount(0);
  await page.getByLabel("Photo shape").selectOption("Tall");
  await expect.poll(() => asked.some((q) => q.includes("shape=tall"))).toBe(true);
});
