import { expect, test } from "@playwright/test";
import { clips, start } from "./video-kit";

// a microphone that beeps once a second
const PRETEND = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"];
test.use({ launchOptions: { args: PRETEND }, permissions: ["microphone"] });

test("a voice is recorded over the video from the playhead", async ({ page }) => {
  await start(page);
  await page.locator("[data-stage]").focus();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+ArrowRight");
  await page.getByRole("button", { name: "Sounds" }).first().click();
  await page.getByRole("radio", { name: "Voice" }).click();
  await page.getByRole("button", { name: "Record" }).click();
  await expect(page.getByText("Starting in 2")).toBeVisible();
  await expect(page.getByText("0:01", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Stop" }).click();
  const voice = clips(page).and(page.locator("[data-type=audio]"));
  await expect(voice).toHaveAttribute("aria-label", /Voice 1\.\w+, at 0:01/);
  await expect(page.getByRole("button", { name: "Record" })).toBeEnabled();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(voice).toHaveCount(0);
});

test("a blocked microphone is said in words", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException("no", "NotAllowedError"));
  });
  await start(page);
  await page.getByRole("button", { name: "Sounds" }).first().click();
  await page.getByRole("radio", { name: "Voice" }).click();
  await page.getByRole("button", { name: "Record" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "microphone is blocked" })).toBeVisible();
});
