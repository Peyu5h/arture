import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("every public page is listed, names itself and says something of its own", async ({
  request,
}) => {
  test.slow();
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /app");
  const map = await (await request.get("/sitemap.xml")).text();
  const paths = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);
  expect(paths.length).toBeGreaterThan(45);
  const seen = { title: new Set(), description: new Set() };
  for (const path of paths) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    const html = await res.text();
    const first = (re: RegExp) => html.match(re)?.[1] ?? "";
    expect(new URL(first(/<link rel="canonical" href="([^"]+)"/)).pathname, path).toBe(path);
    const title = first(/<title>([^<]+)/);
    const description = first(/<meta name="description" content="([^"]+)"/);
    expect(seen.title.has(title), `${path}: ${title}`).toBe(false);
    expect(seen.description.has(description), `${path}: ${description}`).toBe(false);
    seen.title.add(title);
    seen.description.add(description);
    const share = new URL(first(/<meta property="og:image" content="([^"]+)"/)).pathname;
    expect((await request.get(share)).ok(), share).toBe(true);
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g))
      expect(JSON.parse(json!)["@context"]).toBe("https://schema.org");
    if (!path.startsWith("/templates/")) continue;
    const words = first(/<main[^>]*>(.*)<\/main>/s).replace(/<script.*?<\/script>|<[^>]+>/gs, " ");
    expect(words.split(/\s+/).length, path).toBeGreaterThan(110);
  }
});

test("a page that was never written is not there", async ({ request }) => {
  for (const path of ["/templates/resumes/astronaut", "/tools/toaster"])
    expect((await request.get(path)).status()).toBe(404);
});

test("a template opens in its editor from its page", async ({ page }) => {
  await page.goto("/templates/resumes/nurse");
  await page.getByRole("link", { name: "Use this template" }).click();
  await expect(page).toHaveURL(/\/app\/r\//);
  await expect(page.locator("[data-zone]").first()).toBeVisible();
  await page.goto("/templates/documents/meeting-notes");
  await page.getByRole("link", { name: "Use this template" }).click();
  await expect(page).toHaveURL(/\/app\/w\//);
  await expect(page.locator(".doc-title")).toHaveValue("Weekly planning notes");
});

for (const scheme of ["light", "dark"] as const)
  test(`public pages have no accessibility failures in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of ["/templates", "/templates/resumes/nurse", "/tools/resume-builder"]) {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${path} ${v.id}`)).toEqual([]);
    }
  });

test("nothing is cut off on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/templates", "/templates/documents/meeting-notes", "/tools/video-editor"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  }
});
