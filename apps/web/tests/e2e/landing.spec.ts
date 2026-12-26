import { expect, type Page, test } from "@playwright/test";

const changesIn = (page: Page, selector: string) =>
  page.evaluate(async (s) => {
    let n = 0;
    const mo = new MutationObserver((ms) => {
      n += ms.length;
    });
    mo.observe(document.querySelector(s)!, { subtree: true, attributes: true, childList: true });
    await new Promise((r) => setTimeout(r, 1500));
    mo.disconnect();
    return n;
  }, selector);

// a scene that animates off screen drains phones; on screen it must still play
test("scenes off screen stay still and play once scrolled to", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(1500);
  expect(await changesIn(page, "#agents")).toBe(0);
  await page.locator("#agents [role=img]").scrollIntoViewIfNeeded();
  expect(await changesIn(page, "#agents")).toBeGreaterThan(0);
});

// running labels and spinners loop for as long as an agent works, so they belong to css
test("status sweeps and spinners animate in css, not script", async ({ page }) => {
  await page.goto("/");
  for (const s of [".board .animate-shimmer", ".board svg.animate-spin"]) {
    const r = await page
      .locator(s)
      .first()
      .evaluate(async (el) => {
        // read first: the scene may swap the element out during the window
        const css = el.getAnimations().length;
        let n = 0;
        const mo = new MutationObserver((ms) => {
          n += ms.length;
        });
        mo.observe(el, { attributes: true });
        await new Promise((r) => setTimeout(r, 1000));
        mo.disconnect();
        return { scripted: n, css };
      });
    expect(r, s).toEqual({ scripted: 0, css: 1 });
  }
});

test("a finished piece of agent work rolls on to the next by itself", async ({ page }) => {
  await page.goto("/");
  const scene = page.locator("#agents");
  await scene.locator(".flow-pin").evaluate((el) => {
    const top = scrollY + el.getBoundingClientRect().top;
    scrollTo({ top: top + 40, behavior: "instant" });
  });
  const tab = (name: string) => scene.getByRole("button", { name });
  await expect(tab("Invitations")).toHaveAttribute("aria-pressed", "true");
  await expect(tab("Photos")).toHaveAttribute("aria-pressed", "true", { timeout: 25_000 });
  await expect(tab("Invitations")).toHaveAttribute("aria-pressed", "false");
});
