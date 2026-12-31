import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { count, openPdf, sample, tool, upload } from "./pdf-kit";

for (const scheme of ["light", "dark"] as const)
  test(`the pdf editor in ${scheme} has no serious accessibility failures`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.addInitScript((m) => localStorage.setItem("theme", m), scheme);
    const check = async () => {
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const bad = r.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
      expect(bad).toEqual([]);
    };
    await openPdf(page, []);
    await expect(page.getByRole("button", { name: "Choose a PDF" })).toBeVisible();
    await check();
    await page
      .getByLabel("Choose files")
      .setInputFiles([upload("Lease.pdf", await sample(["one", "two"]))]);
    await count(page, "2 pages");
    for (const kind of ["Watermark", "Page numbers", "Header", "Footer"])
      await page.getByLabel(kind, { exact: true }).check();
    await check();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("button", { name: "Download" })).toBeVisible();
    await check();
    await page.keyboard.press("Escape");
    await tool(page, "Sign");
    await check();
  });

test("on a phone the panels open over the pages, and nothing runs off the side", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPdf(page, [upload("Lease.pdf", await sample(["one", "two"]))]);
  const pages = page.getByRole("complementary", { name: "Pages" });
  await page.getByRole("button", { name: "Pages", exact: true }).click();
  await expect(pages.getByRole("button", { name: "Page 2", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await expect(pages).toBeHidden();
  await expect(page.getByRole("complementary", { name: "Settings" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("a pdf opened from the dashboard is listed there, and goes with its files", async ({
  page,
}) => {
  await page.goto("/app");
  await page
    .getByLabel("Choose files to import")
    .setInputFiles(upload("Lease.pdf", await sample(["one"])));
  await page.waitForURL("**/app/f/**");
  await count(page, "1 page");
  // the card shows its first page
  await expect
    .poll(() =>
      page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("arture:thumb:"))),
    )
    .toBe(true);
  await page.goto("/app");
  await expect(page.getByRole("link", { name: /Lease/ }).first()).toHaveAttribute(
    "href",
    /\/app\/f\//,
  );
  const kept = () =>
    page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const open = indexedDB.open("arture-pdf");
          open.onsuccess = () => {
            const all = open.result.transaction("files").objectStore("files").count();
            all.onsuccess = () => {
              open.result.close();
              resolve(all.result);
            };
          };
        }),
    );
  expect(await kept()).toBe(1);
  await page.getByRole("button", { name: "Actions for Lease" }).first().click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect.poll(kept).toBe(0);
});
