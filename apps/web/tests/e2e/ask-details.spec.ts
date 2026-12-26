import { expect, type Page } from "@playwright/test";
import { test } from "./guest";

async function open(page: Page, name: string) {
  const { agentHost } = await (await page.request.get("/api/config")).json();
  test.skip(!agentHost, "no agent configured");
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`/app/d/e2e-details-${name}-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const dock = page.getByRole("region", { name: "Ask Arture" });
  const box = dock.getByLabel("Message Arture");
  const say = async (text: string) => {
    await box.fill(text);
    await box.press("Enter");
  };
  const done = () =>
    expect(dock.getByText(/I added your request/).last()).toBeVisible({ timeout: 15000 });
  return { dock, box, say, done, errors, card: dock.getByRole("form") };
}

test("an invitation asks for its facts first, and what is said stays said", async ({ page }) => {
  const { dock, box, say, done, card, errors } = await open(page, "invite");
  let calls = 0;
  page.on("websocket", (w) =>
    w.on("framesent", (f) => {
      if (/cf_agent_use_chat_request/.test(String(f.payload))) calls++;
    }),
  );
  await say("Wedding invite for Clara & Theo on Saturday 20 September 2027");
  await expect(card).toHaveAccessibleName("Details for the wedding invitation");
  await expect(card.getByLabel("Names")).toHaveValue("Clara & Theo");
  await expect(card.getByLabel("Date", { exact: true })).toHaveValue("Saturday 20 September 2027");
  await expect(dock.getByText("Waiting for you")).toBeVisible();
  // the first empty line is ready to be typed; return goes to the next
  await expect(card.getByLabel("Time", { exact: true })).toBeFocused();
  await page.keyboard.type("4 pm");
  await page.keyboard.press("Enter");
  await expect(card.getByLabel("Venue and address")).toBeFocused();
  await page.keyboard.type("Fernhill House, 8 Orchard Road");
  await card.getByRole("button", { name: "Evening" }).click();
  expect(calls).toBe(0);
  await card.getByRole("button", { name: "Draw it" }).click();
  await done();
  await expect(card).toHaveCount(0);
  const asked = dock.getByRole("definition");
  await expect(asked).toHaveText([
    "Clara & Theo",
    "Saturday 20 September 2027",
    "4 pm",
    "Fernhill House, 8 Orchard Road",
  ]);
  // a change to the design is never held up
  await say("Invitation wording a bit warmer");
  await expect(card).toHaveCount(0);
  await expect(box).toBeVisible();
  expect(errors).toEqual([]);
});

test("samples fill what is empty, and closing gives the words back", async ({ page }) => {
  const { dock, box, say, done, card } = await open(page, "samples");
  await say("Poster for my phone repair shop");
  await expect(card).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  await expect(box).toHaveValue("Poster for my phone repair shop");
  await box.press("Enter");
  await card.getByLabel("Shop").fill("QuickFix");
  await card.getByRole("button", { name: "Use samples" }).click();
  await done();
  await expect(dock.getByRole("definition").first()).toHaveText("QuickFix");
  await expect(dock.getByRole("definition").filter({ hasText: "000 000 0000" })).toBeVisible();
});

test("a piece without facts is drawn at once", async ({ page }) => {
  const { say, done, card } = await open(page, "abstract");
  await say("Abstract poster of overlapping circles");
  await done();
  await expect(card).toHaveCount(0);
});

test("a request we have a finished design for begins from it", async ({ page }) => {
  const { dock, say, done, errors } = await open(page, "start");
  await say("Diwali invite, Friday 6 November, 7 pm, 14 Lake View Road. RSVP 555 0142");
  await done();
  await expect(dock.getByText("Starting from our Diwali evening design")).toBeVisible();
  // what the model is told besides is not part of the conversation
  await expect(dock.getByText(/samples/)).toHaveCount(0);
  await page.reload();
  await expect(dock.getByText("Starting from our Diwali evening design")).toBeVisible();
  await expect(dock.getByText(/samples/)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("their own idea of the page is drawn new", async ({ page }) => {
  const { dock, say, done } = await open(page, "own");
  await say("Minimal Diwali invite, Friday 6 November, 7 pm, 14 Lake View Road. RSVP 555 0142");
  await done();
  await expect(dock.getByText(/Starting from/)).toHaveCount(0);
});
