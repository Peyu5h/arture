import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const BUNDLE = resolve("node_modules/mediabunny/dist/bundles/mediabunny.min.cjs");

declare const Mediabunny: typeof import("mediabunny");

// four seconds of footage made in the page: a bar that moves across and a tone
async function footage(page: Page, name = "beach.mp4") {
  await page.addScriptTag({ path: BUNDLE });
  const data = await page.evaluate(async () => {
    const m = Mediabunny;
    const canvas = new OffscreenCanvas(640, 360);
    const ctx = canvas.getContext("2d")!;
    const target = new m.BufferTarget();
    const out = new m.Output({ format: new m.Mp4OutputFormat(), target });
    const codec = await m.getFirstEncodableVideoCodec(["avc", "vp9", "av1"], {
      width: 640,
      height: 360,
    });
    const video = new m.CanvasSource(canvas, { codec: codec!, bitrate: 1e6 });
    const audio = new m.AudioBufferSource({ codec: "opus", bitrate: 96_000 });
    out.addVideoTrack(video, { frameRate: 30 });
    out.addAudioTrack(audio);
    await out.start();
    const sound = new AudioBuffer({ length: 48_000 * 4, sampleRate: 48_000, numberOfChannels: 1 });
    const wave = sound.getChannelData(0);
    for (let i = 0; i < wave.length; i++) wave[i] = Math.sin(i / 20) * 0.3;
    await audio.add(sound);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = "#2060c0";
      ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = "#f0f0f0";
      ctx.fillRect(i * 5, 0, 40, 360);
      await video.add(i / 30, 1 / 30);
    }
    await out.finalize();
    let s = "";
    for (const b of new Uint8Array(target.buffer!)) s += String.fromCharCode(b);
    return btoa(s);
  });
  return { name, mimeType: "video/mp4", buffer: Buffer.from(data, "base64") };
}

const clips = (page: Page) => page.locator("[data-clip]");
const seconds = async (page: Page) => {
  const [m, s, f] = (await page.locator("[data-time]").textContent())!.split(":").map(Number);
  return m! * 60 + s! + f! / 30;
};
const picture = (page: Page) =>
  page.getByLabel("Preview").evaluate((c) => (c as HTMLCanvasElement).toDataURL("image/jpeg", 0.5));

async function open(page: Page) {
  await page.goto(`/app/v/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await expect(page.getByText("Start with a clip")).toBeVisible();
}

async function start(page: Page) {
  await open(page);
  await page.getByLabel("Choose media to import").setInputFiles(await footage(page));
  await expect(clips(page)).toHaveCount(1);
  await expect(clips(page).first()).toHaveAttribute("aria-label", /beach\.mp4/);
}

test("import, split, trim, add text, play and export", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page);
  const total = page.locator("[data-length]");
  await expect(total).toHaveText(/00:04:00/);

  // split a second in, then take the first part away; the rest closes up
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("s");
  await expect(clips(page)).toHaveCount(2);
  await clips(page).first().click();
  await page.keyboard.press("Delete");
  await expect(clips(page)).toHaveCount(1);
  await expect(total).toHaveText(/00:03:00/);

  // pull the right edge in by about a third
  await clips(page).first().click();
  const box = (await clips(page).first().boundingBox())!;
  await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.66, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(total).not.toHaveText(/00:03:00/);
  await page.keyboard.press("End");
  const length = await seconds(page);
  expect(length).toBeGreaterThan(1.7);
  expect(length).toBeLessThan(2.3);

  await page.keyboard.press("Home");
  await page.getByRole("button", { name: "Text", exact: true }).click();
  await page.getByRole("button", { name: "Add title" }).click();
  await expect(clips(page)).toHaveCount(2);
  const words = page.getByRole("textbox", { name: "Text content" });
  await words.fill("Day one");
  await expect(page.locator("[data-type=text]")).toHaveAttribute("aria-label", /Day one/);

  await words.blur();
  await page.keyboard.press("Home");
  const still = await picture(page);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(() => seconds(page)).toBeGreaterThan(0.6);
  const moving = await picture(page);
  expect(moving).not.toBe(still);
  await page.getByRole("button", { name: "Pause", exact: true }).click();

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("radio", { name: "720p" }).click();
  const saved = page.waitForEvent("download", { timeout: 90_000 });
  await page.getByRole("button", { name: "Export MP4" }).click();
  const file = await saved;
  expect(file.suggestedFilename()).toBe("Untitled video.mp4");
  const bytes = readFileSync(await file.path()).toString("base64");
  const made = await page.evaluate(async (b64) => {
    const m = Mediabunny;
    const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const input = new m.Input({ formats: m.ALL_FORMATS, source: new m.BufferSource(raw) });
    const video = (await input.getPrimaryVideoTrack())!;
    const audio = (await input.getPrimaryAudioTrack())!;
    const stats = await video.computePacketStats();
    const frame = (await new m.CanvasSink(video, { width: 640 }).getCanvas(0.5))!;
    const ctx = frame.canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
    // the words sit across the middle; footage alone is only blue and one light bar
    const { data } = ctx.getImageData(200, 150, 240, 60);
    let light = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i]! > 200) light++;
    let peak = 0;
    for await (const { buffer } of new m.AudioBufferSink(audio).buffers(0.5, 1))
      for (const v of buffer.getChannelData(0)) peak = Math.max(peak, Math.abs(v));
    return {
      w: await video.getDisplayWidth(),
      h: await video.getDisplayHeight(),
      frames: stats.packetCount,
      seconds: await video.computeDuration(),
      light: light / (data.length / 4),
      peak,
    };
  }, bytes);
  expect([made.w, made.h]).toEqual([1280, 720]);
  // the title runs three seconds, longer than the trimmed clip
  expect(made.frames).toBe(Math.round(made.seconds * 30));
  expect(made.seconds).toBeCloseTo(3, 1);
  expect(made.light).toBeGreaterThan(0.05);
  expect(made.peak).toBeGreaterThan(0.1);
});

test("trimming a clip keeps the cut after it closed", async ({ page }) => {
  await start(page);
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press("Shift+ArrowRight");
    await page.keyboard.press("s");
  }
  await expect(clips(page)).toHaveCount(3);
  await page.keyboard.press("Escape");
  const length = page.locator("[data-length]");
  const middle = (await clips(page).nth(1).boundingBox())!;
  await clips(page).nth(1).click();
  await page.mouse.move(middle.x + middle.width - 3, middle.y + 30);
  await page.mouse.down();
  await page.mouse.move(middle.x + middle.width / 2, middle.y + 30, { steps: 6 });
  await page.mouse.up();
  await expect(length).toHaveText(/00:03:[12]\d/);
  // the front edge follows the pointer and closes up when let go
  await page.mouse.move(middle.x + 3, middle.y + 30);
  await page.mouse.down();
  await page.mouse.move(middle.x + middle.width / 4, middle.y + 30, { steps: 6 });
  await page.mouse.up();
  await expect(length).toHaveText(/00:03:0\d/);
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await expect(length).toHaveText(/00:04:00/);
});

test("an edit and its footage are still there after a reload", async ({ page }) => {
  await start(page);
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("s");
  await expect(clips(page)).toHaveCount(2);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.reload();
  await expect(clips(page)).toHaveCount(2);
  await expect(page.getByText("is not on this device")).toHaveCount(0);
  await page.keyboard.press("End");
  await expect.poll(() => seconds(page)).toBeCloseTo(4, 1);
});

test("opening a project never clears footage another project still uses", async ({ page }) => {
  await start(page);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const first = page.url();
  // a list this version cannot read must not look like an empty one
  await page.evaluate(() => localStorage.setItem("arture:docs", '[{"kind":"unknown"}]'));
  await open(page);
  await page.waitForTimeout(1500);
  await page.goto(first);
  await expect(clips(page)).toHaveCount(1);
  await page.waitForTimeout(500);
  await expect(page.getByText("is not on this device")).toHaveCount(0);
});

test("a file that cannot be read says so and leaves the edit alone", async ({ page }) => {
  await open(page);
  await page.getByLabel("Choose media to import").setInputFiles({
    name: "broken.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from("not a video"),
  });
  await expect(page.getByText(/broken\.mp4/).first()).toBeVisible();
  await expect(clips(page)).toHaveCount(0);
  await expect(page.getByText("Start with a clip")).toBeVisible();
});

test("footage imported on the dashboard opens as a video", async ({ page }) => {
  await page.goto("/app");
  const file = await footage(page, "holiday.mp4");
  await page.locator("header input[type=file]").setInputFiles(file);
  await expect(page).toHaveURL(/\/app\/v\/[\w-]+$/);
  await expect(clips(page)).toHaveCount(1);
  await page.getByRole("link", { name: "All designs" }).click();
  const card = page.locator("#recent").getByRole("link", { name: /^holiday/ });
  await expect(card).toHaveAttribute("href", /^\/app\/v\//);
});

for (const scheme of ["light", "dark"] as const)
  test(`no serious accessibility failures in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.addInitScript((m) => localStorage.setItem("theme", m), scheme);
    await start(page);
    await page.getByRole("button", { name: "Text", exact: true }).click();
    await page.getByRole("button", { name: "Add title" }).click();
    await expect(clips(page)).toHaveCount(2);
    const r = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const bad = r.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    expect(bad).toEqual([]);
  });
