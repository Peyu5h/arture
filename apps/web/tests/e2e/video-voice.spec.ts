import { expect, test } from "@playwright/test";
import { clips, open, start } from "./video-kit";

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

test("a recording given up while the browser asks does not get in the way", async ({ page }) => {
  // the first ask is answered long after the second
  await page.addInitScript(() => {
    const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const streams: MediaStream[] = [];
    let asked = 0;
    navigator.mediaDevices.getUserMedia = async (c) => {
      const late = asked++ === 0;
      if (late) await new Promise((r) => setTimeout(r, 2500));
      const s = await ask(c);
      streams.push(s);
      return s;
    };
    const live = () => streams.filter((s) => s.getTracks().some((t) => t.readyState === "live"));
    Object.assign(window, { open: () => [streams.length, live().length] });
  });
  await start(page);
  await page.getByRole("button", { name: "Sounds" }).first().click();
  const voice = page.getByRole("radio", { name: "Voice" });
  await voice.click();
  await page.getByRole("button", { name: "Record" }).click();
  await expect(page.getByText("Allow the microphone")).toBeVisible();
  // the panel is left and opened again, and with it a new recording
  await page.getByRole("radio", { name: "Music" }).click();
  await voice.click();
  await page.getByRole("button", { name: "Record" }).click();
  await expect(page.getByText("0:01", { exact: true })).toBeVisible();
  const open = () => page.evaluate(() => (window as unknown as { open(): number[] }).open());
  await expect.poll(open).toEqual([2, 1]);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(clips(page).and(page.locator("[data-type=audio]"))).toHaveCount(1);
  await expect.poll(open).toEqual([2, 0]);
});

// eight seconds that speak for one and pause for one, by turns
function talk() {
  const rate = 16_000;
  const out = Buffer.alloc(44 + rate * 8 * 2);
  out.write("RIFF", 0);
  out.writeUInt32LE(out.length - 8, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(rate * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(out.length - 44, 40);
  for (let i = 0; i < rate * 8; i++)
    if (Math.floor(i / rate) % 2 === 0) out.writeInt16LE(Math.sin(i / 8) * 12_000, 44 + i * 2);
  return { name: "talk.wav", mimeType: "audio/wav", buffer: out };
}

test("the pauses are cut out of a voice in one step", async ({ page }) => {
  await open(page);
  await page.getByLabel("Choose media to import").setInputFiles(talk());
  await clips(page)
    .first()
    .click({ position: { x: 60, y: 20 } });
  await expect(page.locator("[data-length]")).toHaveText(/00:08:00/);
  await page.getByRole("button", { name: "Cut out the pauses" }).click();
  await expect(page.getByText("Cut 4 pauses")).toBeVisible();
  await expect(clips(page)).toHaveCount(4);
  // a breath stays on both sides of what is said
  await expect(page.locator("[data-length]")).toHaveText(/00:04:(1|2)\d/);
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  await expect(clips(page)).toHaveCount(1);
});
