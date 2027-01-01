import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const panel = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Panels" })
    .getByRole("button", { name: new RegExp(`^${name}`) })
    .click();
const sheet = (page: Page) => page.getByRole("region", { name: "Resume" });
// words stand in pieces on the page, so they are read as one line
const read = (page: Page) => sheet(page).evaluate((el) => el.textContent ?? "");
const parts = (page: Page) =>
  page
    .getByRole("list", { name: "Parts" })
    .locator(":scope > li [data-spot] button[aria-expanded]");

async function open(page: Page, template?: RegExp) {
  await page.goto(`/app/r/e2e-${crypto.randomUUID()}`);
  await expect(page.getByRole("heading", { name: "How do you want to begin?" })).toBeVisible();
  if (!template) return;
  await page.getByRole("button", { name: /From a template/ }).click();
  await page.getByRole("button", { name: template }).click();
  await expect(sheet(page).getByRole("img", { name: "Page 1 of" })).toBeVisible();
}

test("a template is written over, set another way and kept", async ({ page }) => {
  await open(page, /^Simple resume/);
  await page.getByRole("button", { name: /^You/ }).click();
  await page.getByLabel("Name", { exact: true }).fill("Robin Vale");
  await expect.poll(() => read(page)).toContain("Robin Vale");
  await panel(page, "Design");
  await page.getByRole("button", { name: /^Ledger/ }).click();
  await expect.poll(() => read(page)).toContain("ROBIN VALE");
  expect(await read(page)).toContain("Run the day to day of an office of 60 people");
  await expect(page.getByLabel("Resume title")).toHaveValue("Claire Donnelly resume");
  await expect(page.getByTitle("Saved on this device")).toBeVisible();
  await page.reload();
  await expect.poll(() => read(page)).toContain("ROBIN VALE");
});

test("parts and jobs are moved by dragging and with the keys", async ({ page }) => {
  await open(page, /^Simple resume/);
  await expect(parts(page).first()).toContainText("Summary");
  const skills = page.getByRole("button", { name: "Move Skills" });
  const top = (await page.getByRole("button", { name: "Move Summary" }).boundingBox())!;
  await skills.hover();
  await page.mouse.down();
  await page.mouse.move(top.x + 5, top.y - 8, { steps: 8 });
  await page.mouse.up();
  await expect(parts(page).first()).toContainText("Skills");
  await page.getByRole("button", { name: "Move Skills" }).press("ArrowDown");
  await expect(parts(page).first()).toContainText("Summary");
  await page.keyboard.press("ControlOrMeta+z");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(parts(page)).toContainText(["Summary", "Experience", "Education", "Skills"]);
});

test("a point begins on enter, and a pasted list becomes points", async ({ page }) => {
  await open(page, /^Simple resume/);
  await sheet(page).locator("[data-zone]:not([data-zone$='/'])").first().click();
  const point = (n: number) => page.getByRole("textbox", { name: `Point ${n}`, exact: true });
  await point(1).click();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Moved 30 desks in a weekend");
  await expect.poll(() => read(page)).toContain("Moved 30 desks in a weekend");
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.setData("text/plain", "\n• One of them\n• Two of them");
    document.activeElement!.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
    );
  });
  await expect(point(3)).toHaveValue("Two of them");
});

test("what is exported can be read back in", async ({ page }) => {
  await open(page, /^Nurse/);
  const save = async (what: RegExp) => {
    await page.getByRole("button", { name: "Export" }).click();
    const [file] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("menuitem", { name: what }).click(),
    ]);
    return { name: file.suggestedFilename(), path: await file.path() };
  };
  const pdf = await save(/^PDF/);
  expect(pdf.name).toBe("Amara Cole resume.pdf");
  const word = await save(/^Word/);
  for (const { name, path } of [pdf, word]) {
    await open(page);
    await page
      .getByLabel("Choose a resume")
      .setInputFiles({ name, mimeType: "", buffer: readFileSync(path) });
    await expect.poll(() => read(page)).toContain("Look after up to eight patients a shift");
    const text = await read(page);
    for (const part of [
      "Amara Cole",
      "amara.cole@example.com",
      "Senior staff nurse",
      "BSc Nursing",
    ])
      expect(text).toContain(part);
    await panel(page, "Check");
    await expect(page.getByText("Nothing stands out")).toBeVisible();
  }
});

test("a file that cannot be read is named, and nothing is lost", async ({ page }) => {
  await open(page, /^Chef/);
  await page
    .getByLabel("Choose a resume")
    .setInputFiles({ name: "scan.pdf", mimeType: "", buffer: Buffer.from("not a pdf") });
  await expect(page.getByText("scan.pdf was not read")).toBeVisible();
  expect(await read(page)).toContain("Noor Haddad");
});

test("it is checked, and held next to a job", async ({ page }) => {
  await open(page, /^Data analyst/);
  await sheet(page).locator("[data-zone='person/']").click();
  await page.getByLabel("Email").fill("");
  await panel(page, "Check");
  await page.getByRole("button", { name: /no email address/ }).click();
  await expect(page.getByLabel("Email")).toBeFocused();
  await panel(page, "Check");
  await page
    .getByLabel("Next to a job")
    .fill("You write SQL daily. SQL and dbt models. dbt tests.");
  await expect(page.getByRole("heading", { name: "Not in your resume" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: /^dbt$/ })).toBeVisible();
});

test("the agent writes what it was told and nothing else", async ({ page }) => {
  await open(page, /^Simple resume/);
  await panel(page, "Ask Arture");
  const ask = async (words: string) => {
    await page.getByLabel("Message Arture").fill(words);
    await page.keyboard.press("Enter");
  };
  await ask("Say what I am like");
  await expect.poll(() => read(page), { timeout: 20_000 }).toContain("Keeps things in order");
  await ask("invent something");
  await expect(page.getByText("I left that out")).toBeVisible({ timeout: 20_000 });
  expect(await read(page)).not.toContain("Globex");
  await ask("do design-band");
  await expect(page.getByText("Done.").nth(1)).toBeVisible({ timeout: 20_000 });
});

for (const colorScheme of ["light", "dark"] as const)
  test(`the panels have no accessibility failures in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await open(page, /^Teacher/);
    await sheet(page).locator("[data-zone]:not([data-zone$='/'])").first().click();
    for (const name of ["Content", "Design", "Check"]) {
      if (name !== "Content") await panel(page, name);
      await page.waitForTimeout(300);
      const { violations } = await new AxeBuilder({ page }).exclude("svg").analyze();
      const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => `${name} ${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    }
  });

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 780 }, hasTouch: true });
  test("a tap on the page opens its line in the form", async ({ page }) => {
    await open(page, /^Nurse/);
    await sheet(page).locator("[data-zone]:not([data-zone$='/'])").first().tap();
    const form = page.getByRole("complementary", { name: "Content" });
    await expect(form.getByLabel("What you were")).toBeFocused();
    await form.getByLabel("What you were").fill("Ward sister");
    await expect.poll(() => read(page)).toContain("Ward sister");
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBeLessThanOrEqual(390);
  });
});
