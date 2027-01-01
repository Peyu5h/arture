import { join, resolve } from "node:path";
import { test as base, expect, type Page } from "@playwright/test";

// one guest per worker: a fresh anonymous sign-in per test trips the auth rate limit
const test = base.extend<object, { guest: string }>({
  guest: [
    async ({ playwright }, use, info) => {
      const baseURL = info.project.use.baseURL;
      const file = join(info.project.outputDir, `guest-video-${info.workerIndex}.json`);
      const ctx = await playwright.request.newContext({ baseURL });
      await ctx.post("/api/auth/sign-in/anonymous", {
        data: {},
        headers: { origin: baseURL ?? "" },
      });
      await ctx.storageState({ path: file });
      await ctx.dispose();
      await use(file);
    },
    { scope: "worker" },
  ],
  storageState: ({ guest }, use) => use(guest),
});

const BUNDLE = resolve("node_modules/mediabunny/dist/bundles/mediabunny.min.cjs");
declare const Mediabunny: typeof import("mediabunny");

// eight seconds of somebody talking, quiet from 2 to 3.5 and from 5 to 6
async function talk(page: Page) {
  await page.addScriptTag({ path: BUNDLE });
  const data = await page.evaluate(async () => {
    const m = Mediabunny;
    const canvas = new OffscreenCanvas(320, 180);
    const ctx = canvas.getContext("2d")!;
    const target = new m.BufferTarget();
    const out = new m.Output({ format: new m.Mp4OutputFormat(), target });
    const codec = await m.getFirstEncodableVideoCodec(["avc", "vp9", "av1"], {
      width: 320,
      height: 180,
    });
    const video = new m.CanvasSource(canvas, { codec: codec!, bitrate: 3e5 });
    const audio = new m.AudioBufferSource({ codec: "opus", bitrate: 64_000 });
    out.addVideoTrack(video, { frameRate: 30 });
    out.addAudioTrack(audio);
    await out.start();
    const rate = 48_000;
    const sound = new AudioBuffer({ length: rate * 8, sampleRate: rate, numberOfChannels: 1 });
    const wave = sound.getChannelData(0);
    for (let i = 0; i < wave.length; i++) {
      const t = i / rate;
      const still = (t > 2 && t < 3.5) || (t > 5 && t < 6);
      wave[i] = still
        ? 0.004 * Math.sin(i / 7)
        : 0.4 * Math.sin(i / 40) * Math.abs(Math.sin(t * 9));
    }
    await audio.add(sound);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = `hsl(${i} 40% 40%)`;
      ctx.fillRect(0, 0, 320, 180);
      await video.add(i / 30, 1 / 30);
    }
    await out.finalize();
    let s = "";
    for (const b of new Uint8Array(target.buffer!)) s += String.fromCharCode(b);
    return btoa(s);
  });
  return { name: "talk.mp4", mimeType: "video/mp4", buffer: Buffer.from(data, "base64") };
}

const clips = (page: Page) => page.locator("[data-clip]");
const total = (page: Page) => page.locator("[data-length]");
const dock = (page: Page) => page.getByRole("region", { name: "Ask Arture" });

async function ask(page: Page, text: string) {
  await dock(page).getByLabel("Message Arture").fill(text);
  await dock(page).getByLabel("Message Arture").press("Enter");
}

async function start(page: Page) {
  const { agentHost } = await (await page.request.get("/api/config")).json();
  test.skip(!agentHost, "no agent configured");
  await page.goto(`/app/v/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await expect(page.getByText("Start with a clip")).toBeVisible();
}

test("cuts the pauses, fades and titles from words, and takes each back", async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await start(page);
  await page.getByLabel("Choose media to import").setInputFiles(await talk(page));
  await expect(total(page)).toHaveText(/00:08:00/);

  await page.getByRole("button", { name: "Ask Arture" }).click();
  await expect(dock(page).getByRole("button", { name: /Upright for stories/ })).toBeVisible();
  await dock(page)
    .getByRole("button", { name: /Cut the pauses/ })
    .click();
  await expect(dock(page).getByText(/offline model/)).toBeVisible({ timeout: 20_000 });
  // about two seconds gone, a breath left in each place
  await expect(clips(page)).toHaveCount(3);
  await expect(total(page)).toHaveText(/00:0[5-6]:\d\d/);
  const card = dock(page).getByRole("region", { name: "Cut the pauses" });
  await expect(card.locator("img")).toBeVisible();
  await card.getByRole("button", { name: "Show steps" }).click();
  await expect(card.getByRole("listitem")).toHaveText([
    "Listened for pauses",
    "Cut the pauses",
    "Checked how it looks",
  ]);
  // a step outlines what it changed on the timeline
  await card.getByRole("listitem").nth(1).hover();
  await expect(page.locator("[data-touched]")).toHaveCount(3);
  await dock(page).getByLabel("Message Arture").hover();
  await expect(page.locator("[data-touched]")).toHaveCount(0);

  await ask(page, "Day one");
  await expect(page.locator("[data-type=text]")).toHaveAttribute("aria-label", /Day one/);
  await expect(dock(page).getByText(/offline model/)).toHaveCount(2, { timeout: 20_000 });

  // the newest request alone, then the one before it
  await dock(page).getByRole("button", { name: "Undo" }).click();
  await expect(page.locator("[data-type=text]")).toHaveCount(0);
  await expect(clips(page)).toHaveCount(3);
  await card.getByRole("button", { name: /Undo|Rewind/ }).click();
  await expect(total(page)).toHaveText(/00:08:00/);
  await expect(clips(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("a promo out of nothing shows stock pictures, and goes again with one undo", async ({
  page,
}) => {
  await start(page);
  // the same bytes twice would be one file
  const shot = (x: number) =>
    page.screenshot({ type: "jpeg", clip: { x, y: 0, width: 270, height: 480 } });
  const [warm, fresh] = [await shot(0), await shot(300)];
  const headers = { "access-control-allow-origin": "*" };
  await page.route("https://images.pexels.com/**", (r) =>
    // one of them is gone by the time it is asked for
    r.request().url().includes("warm-0")
      ? r.fulfill({ status: 404, headers })
      : r.fulfill({
          body: r.request().url().includes("warm") ? warm : fresh,
          contentType: "image/jpeg",
          headers,
        }),
  );
  await page.route("**/api/photos?**", (r) => {
    const q = new URL(r.request().url()).searchParams;
    expect(q.get("shape")).toBe("wide");
    const name = q.get("q")!.split(" ")[0];
    const photos = [0, 1, 2, 3].map((n) => ({
      id: `${name}-${n}`,
      provider: "pexels",
      w: 1080,
      h: 1920,
      thumb: `https://images.pexels.com/${name}-${n}/small`,
      full: `https://images.pexels.com/${name}-${n}/full`,
      alt: `${name} number ${n}`,
      author: "Mara Lind",
      authorUrl: "https://www.pexels.com/@mara",
    }));
    return r.fulfill({ json: { ok: true, photos, errors: [], missing: [] } });
  });
  await page.getByRole("button", { name: "Ask Arture" }).click();
  await ask(page, "A promo for our bakery");
  await expect(dock(page).getByText(/offline model/)).toBeVisible({ timeout: 30_000 });
  // the first of each that could be drawn, in the places of the template's samples
  const shots = page.locator("[data-clip][data-type=image]");
  await expect(shots.and(page.getByLabel(/warm number 1/i))).toHaveCount(1);
  await expect(shots.and(page.getByLabel(/fresh number 0/i))).toHaveCount(1);
  await expect(total(page)).toHaveText(/00:15:00/);
  const card = dock(page).getByRole("region", { name: "Make a promo" });
  await card.getByRole("button", { name: "Show steps" }).click();
  await expect(card.getByRole("listitem").first()).toContainText("Looked through pictures");

  await card.getByRole("button", { name: "Undo" }).click();
  await expect(clips(page)).toHaveCount(0);
});

test("stock footage goes in, and an old film look is laid over it", async ({ page }) => {
  await start(page);
  const file = await talk(page);
  const thumb = await page.screenshot({
    type: "jpeg",
    clip: { x: 0, y: 0, width: 320, height: 180 },
  });
  const headers = { "access-control-allow-origin": "*" };
  await page.route("https://videos.pexels.com/**", (r) =>
    r.fulfill(
      r.request().url().endsWith(".mp4")
        ? { body: file.buffer, contentType: "video/mp4", headers }
        : { body: thumb, contentType: "image/jpeg", headers },
    ),
  );
  await page.route("**/api/clips?**", (r) => {
    const at = "https://videos.pexels.com/dough";
    const clip = {
      id: "7",
      provider: "pexels",
      w: 1920,
      h: 1080,
      seconds: 8,
      thumb: `${at}.jpg`,
      preview: `${at}-small.mp4`,
      files: [{ w: 1920, h: 1080, url: `${at}.mp4` }],
      alt: "Hands kneading dough",
      author: "Mara Lind",
      authorUrl: "https://www.pexels.com/@mara",
      page: "https://www.pexels.com/video/7",
    };
    return r.fulfill({ json: { ok: true, clips: [clip], errors: [], missing: [] } });
  });
  await page.getByRole("button", { name: "Ask Arture" }).click();
  await ask(page, "Some footage of dough");
  const shot = page.locator("[data-clip][data-type=video]");
  await expect(shot).toHaveAttribute("aria-label", /Hands kneading dough/, { timeout: 30_000 });
  await expect(total(page)).toHaveText(/00:03:00/);

  await ask(page, "Make it look like an old film");
  await expect(shot.locator("[data-effects]")).toHaveCount(1, { timeout: 20_000 });
  const card = dock(page).getByRole("region", { name: "Make it an old film" });
  await expect(card.locator("img")).toBeVisible();
  await card.getByRole("button", { name: "Undo" }).click();
  await expect(shot.locator("[data-effects]")).toHaveCount(0);
  await expect(shot).toHaveCount(1);
});

test("the conversation and the edit are there after a reload", async ({ page }) => {
  await start(page);
  // nothing of the agent is loaded for somebody who only looks
  await expect(dock(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Ask Arture" }).click();
  await expect(dock(page).getByRole("button", { name: /Countdown/ })).toBeVisible();

  await ask(page, "What should the title be?");
  await dock(page).getByRole("button", { name: "The harbour" }).click();
  await expect(page.locator("[data-type=text]")).toHaveAttribute("aria-label", /The harbour/, {
    timeout: 20_000,
  });
  await expect(dock(page).getByText(/offline model/)).toBeVisible({ timeout: 20_000 });

  // typed commands run at once, without the agent
  await ask(page, "undo that");
  await expect(page.locator("[data-type=text]")).toHaveCount(0);
  await ask(page, "redo");
  await expect(page.locator("[data-type=text]")).toHaveCount(1);

  // it goes on behind another panel
  await page.getByRole("button", { name: "Media", exact: true }).click();
  await expect(dock(page)).toBeHidden();
  await page.getByRole("button", { name: "Ask Arture" }).click();
  await expect(dock(page).getByText(/offline model/)).toBeVisible();

  await page.waitForTimeout(500);
  await page.reload();
  await expect(dock(page).getByText(/offline model/)).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("[data-type=text]")).toHaveCount(1);
});

test("it presses the editor's own buttons, on what is chosen", async ({ page }) => {
  await start(page);
  await page.getByLabel("Choose media to import").setInputFiles(await talk(page));
  await expect(total(page)).toHaveText(/00:08:00/);
  await page.getByRole("button", { name: "Ask Arture" }).click();
  await clips(page).first().click();
  await ask(page, "do detach");
  await expect(clips(page)).toHaveCount(2);
  await ask(page, "do export");
  await expect(
    dock(page)
      .getByText(/only the person can do|offline model/)
      .last(),
  ).toBeVisible();
});
