import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const BUNDLE = resolve("node_modules/mediabunny/dist/bundles/mediabunny.min.cjs");

declare const Mediabunny: typeof import("mediabunny");

// four seconds of footage made in the page: a bar that moves across and a tone
async function footage(page: Page, name = "beach.mp4", colour = "#2060c0") {
  await page.addScriptTag({ path: BUNDLE });
  const data = await page.evaluate(async (colour) => {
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
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = "#f0f0f0";
      ctx.fillRect(i * 5, 0, 40, 360);
      await video.add(i / 30, 1 / 30);
    }
    await out.finalize();
    let s = "";
    for (const b of new Uint8Array(target.buffer!)) s += String.fromCharCode(b);
    return btoa(s);
  }, colour);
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

// a blue clip and then a red one
async function startTwo(page: Page) {
  await open(page);
  const files = [await footage(page), await footage(page, "sunset.mp4", "#c03020")];
  await page.getByLabel("Choose media to import").setInputFiles(files);
  await expect(clips(page)).toHaveCount(2);
  await page.keyboard.press("Escape");
}

// the colour in the middle of a part of the preview, 0 to 1 across and down
const colourAt = (page: Page, x: number, y: number) =>
  page.getByLabel("Preview").evaluate(
    (c, at) => {
      const canvas = c as HTMLCanvasElement;
      const px = [Math.floor(canvas.width * at.x), Math.floor(canvas.height * at.y)] as const;
      const [r, g, b] = canvas.getContext("2d")!.getImageData(...px, 1, 1).data;
      return r! + g! + b! < 60 ? "black" : r! > b! ? "red" : "blue";
    },
    { x, y },
  );
const cut = (page: Page) => page.locator("[data-cut]").first();

test("a transition is added, changed, seen and undone from the keyboard", async ({ page }) => {
  await startTwo(page);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("t");
  await expect(cut(page)).toHaveAttribute("aria-label", "Crossfade, at 0:04");
  await expect(cut(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitemradio", { name: "Push" }).press("Enter");
  await page.getByRole("menuitemradio", { name: "1 s", exact: true }).press("Enter");
  await expect(cut(page)).toHaveAttribute("aria-label", "Push, at 0:04");
  // half of each clip is on show at the cut
  await expect.poll(() => colourAt(page, 0.3, 0.9)).toBe("blue");
  await expect.poll(() => colourAt(page, 0.7, 0.9)).toBe("red");

  // keys pressed while the menu is still closing are for the editor again
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+z");
  await expect(cut(page)).toHaveAttribute("aria-label", "Crossfade, at 0:04");
  await page.keyboard.press("Control+z");
  await expect(cut(page)).toHaveAttribute("aria-label", "Add a transition, at 0:04");
  await page.keyboard.press("Control+Shift+z");
  // a transition cannot outlive the cut it is on
  await expect(cut(page)).toHaveAttribute("aria-label", "Crossfade, at 0:04");
  await clips(page)
    .first()
    .click({ position: { x: 60, y: 30 } });
  await page.getByLabel("Length, in seconds").fill("2");
  await page.keyboard.press("Enter");
  await expect(cut(page)).toHaveCount(0);
});

test("fades are pulled in from the corners and set by number", async ({ page }) => {
  await start(page);
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  const fade = page.getByLabel("Fade in, in seconds");
  await expect(fade).toHaveValue("0");
  const h = (await page.locator("[data-fade=fadeIn]").boundingBox())!;
  await page.mouse.move(h.x + 7, h.y + 5);
  await page.mouse.down();
  await page.mouse.move(h.x + 160, h.y + 12, { steps: 5 });
  await page.mouse.up();
  await expect(fade).not.toHaveValue("0");
  expect(Number(await fade.inputValue())).toBeGreaterThan(0.4);
  await page.keyboard.press("Home");
  await expect.poll(() => colourAt(page, 0.5, 0.5)).toBe("black");
  await page.keyboard.press("Control+z");
  await expect(fade).toHaveValue("0");
  await expect.poll(() => colourAt(page, 0.5, 0.5)).toBe("blue");
  await page.getByLabel("Fade out, in seconds").fill("1");
  await page.keyboard.press("Enter");
  await page.locator("[data-ruler]").click({ position: { x: 5, y: 10 } });
  await page.keyboard.press("End");
  await expect.poll(() => colourAt(page, 0.3, 0.5)).toBe("black");
});

test("two keys move the picture between them, and can be moved themselves", async ({ page }) => {
  await start(page);
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  const x = page.getByLabel("X", { exact: true });
  const diamond = page.getByRole("button", { name: "Key for X at the playhead" });
  const marks = page.locator("[data-key]");
  await page.keyboard.press("Home");
  await diamond.click();
  await expect(diamond).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(diamond).toHaveAttribute("aria-pressed", "false");
  await x.fill("1920");
  await x.press("Enter");
  await x.blur();
  await expect(marks).toHaveCount(2);
  // halfway it is half a frame to the right, so the left half shows the background
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(x).toHaveValue("960");
  await expect.poll(() => colourAt(page, 0.25, 0.9)).toBe("black");
  await expect.poll(() => colourAt(page, 0.9, 0.9)).toBe("blue");

  await marks.nth(1).focus();
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(marks.nth(1)).toHaveAttribute("data-key", "50");
  await expect(x).toHaveValue("1152");
  await page.keyboard.press("Control+z");
  await expect(marks.nth(1)).toHaveAttribute("data-key", "60");
  await marks.nth(1).focus();
  await page.keyboard.press("Delete");
  await expect(marks).toHaveCount(1);
  await expect(clips(page)).toHaveCount(1);
  await expect(x).toHaveValue("0");
});

test("the export shows and sounds like the preview", async ({ page }) => {
  test.setTimeout(150_000);
  await startTwo(page);
  // twice as fast, a fade in, a turn, a title that types on and a wipe between the clips
  for (const i of [0, 1]) {
    await clips(page)
      .nth(i)
      .click({ position: { x: 100, y: 30 } });
    await page.getByLabel("Speed, 1 is as filmed").fill("2");
    await page.keyboard.press("Enter");
  }
  await expect(page.locator("[data-length]")).toHaveText(/00:04:00/);
  await page.getByRole("combobox", { name: "Transition" }).click();
  await page.getByRole("option", { name: "Wipe" }).click();
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  await page.getByLabel("Fade in, in seconds").fill("0.5");
  await page.keyboard.press("Enter");
  await page.locator("[data-ruler]").click({ position: { x: 2, y: 10 } });
  await page.keyboard.press("Home");
  await clips(page)
    .first()
    .click({ position: { x: 100, y: 30 } });
  await page.getByRole("button", { name: "Key for rotation at the playhead" }).click();
  await page.keyboard.press("Shift+ArrowRight");
  await page.getByLabel("Rotation, in degrees").fill("30");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Text", exact: true }).click();
  await page.getByRole("button", { name: "Add title" }).click();
  await page.getByRole("combobox", { name: "Entrance" }).click();
  await page.getByRole("option", { name: "Type on" }).click();

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("radio", { name: "720p" }).click();
  const saved = page.waitForEvent("download", { timeout: 110_000 });
  await page.getByRole("button", { name: "Export MP4" }).click();
  const bytes = readFileSync(await (await saved).path()).toString("base64");
  await page.keyboard.press("Escape");

  const FRAMES = [4, 12, 24, 37, 57, 60, 63, 90];
  const loud = await page.evaluate(
    async ({ b64, at }) => {
      const m = Mediabunny;
      const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const input = new m.Input({ formats: m.ALL_FORMATS, source: new m.BufferSource(raw) });
      const sink = new m.CanvasSink((await input.getPrimaryVideoTrack())!, { width: 160 });
      const small = (c: CanvasImageSource) => {
        const ctx = new OffscreenCanvas(160, 90).getContext("2d")!;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(c, 0, 0, 160, 90);
        return ctx.getImageData(0, 0, 160, 90).data;
      };
      const made = new Map<number, Uint8ClampedArray>();
      for (const f of at) made.set(f, small((await sink.getCanvas((f + 0.5) / 30))!.canvas));
      // how far the preview is from each exported frame, 0 to 255
      Object.assign(window, {
        far: (f: number) => {
          const [a, b] = [
            small(document.querySelector("canvas[aria-label=Preview]")!),
            made.get(f)!,
          ];
          return a.reduce((sum, v, i) => sum + Math.abs(v - b[i]!), 0) / a.length;
        },
      });
      const peak = async (from: number) => {
        let most = 0;
        const sound = new m.AudioBufferSink((await input.getPrimaryAudioTrack())!);
        for await (const { buffer, timestamp } of sound.buffers(from, from + 0.05))
          buffer.getChannelData(0).forEach((v, i) => {
            const t = timestamp + i / buffer.sampleRate;
            if (t >= from && t < from + 0.05) most = Math.max(most, Math.abs(v));
          });
        return most;
      };
      return { start: await peak(0), half: await peak(0.225), full: await peak(1) };
    },
    { b64: bytes, at: FRAMES },
  );
  expect(loud.full).toBeCloseTo(0.3, 1);
  expect(loud.half / loud.full).toBeCloseTo(0.5, 1);
  expect(loud.start / loud.full).toBeLessThan(0.2);

  await page.locator("[data-ruler]").click({ position: { x: 2, y: 10 } });
  await page.keyboard.press("Home");
  let now = 0;
  for (const f of FRAMES) {
    for (; now + 30 <= f; now += 30) await page.keyboard.press("Shift+ArrowRight");
    for (; now < f; now++) await page.keyboard.press("ArrowRight");
    const far = (g: number) =>
      page.evaluate((g) => (window as unknown as { far: (f: number) => number }).far(g), g);
    await expect.poll(() => far(f), { message: `frame ${f}` }).toBeLessThan(4);
    for (const other of FRAMES) if (other !== f) expect(await far(other)).toBeGreaterThan(4);
  }
});

test("a headline keeps its typeface after a reload and in the export", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Text", exact: true }).click();
  await page.getByRole("button", { name: "Add headline" }).click();
  await page.keyboard.press("Escape");
  await page.addScriptTag({ path: BUNDLE });
  // how much of the picture the white words cover, as parts of its width and height
  const words = `(source) => {
    const ctx = new OffscreenCanvas(640, 360).getContext("2d");
    ctx.drawImage(source, 0, 0, 640, 360);
    const { data } = ctx.getImageData(0, 0, 640, 360);
    let [l, r, t, b, ink] = [640, 0, 360, 0, 0];
    for (let i = 0; i < data.length; i += 4)
      if (data[i] > 128) {
        const [x, y] = [(i / 4) % 640, Math.floor(i / 2560)];
        [l, r, t, b, ink] = [Math.min(l, x), Math.max(r, x), Math.min(t, y), Math.max(b, y), ink + 1];
      }
    return { w: r - l, h: b - t, ink };
  }`;
  const shown = () =>
    page.evaluate(`(${words})(document.querySelector("canvas[aria-label=Preview]"))`) as Promise<{
      w: number;
      h: number;
      ink: number;
    }>;
  const anton = () =>
    page.evaluate(() =>
      [...document.fonts].some((f) => f.family.includes("Anton") && f.status === "loaded"),
    );
  await expect.poll(anton).toBe(true);
  await expect.poll(async () => (await shown()).ink).toBeGreaterThan(1000);
  const first = await shown();
  // the condensed face; the fallback is far wider for its height
  expect(first.w / first.h).toBeLessThan(5);

  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.reload();
  await expect(clips(page)).toHaveCount(1);
  await expect.poll(anton).toBe(true);
  await expect.poll(shown).toEqual(first);

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("radio", { name: "720p" }).click();
  const saved = page.waitForEvent("download", { timeout: 60_000 });
  await page.getByRole("button", { name: "Export MP4" }).click();
  const b64 = readFileSync(await (await saved).path()).toString("base64");
  await page.addScriptTag({ path: BUNDLE });
  const made = (await page.evaluate(`(async () => {
    const m = Mediabunny;
    const raw = Uint8Array.from(atob("${b64}"), (c) => c.charCodeAt(0));
    const input = new m.Input({ formats: m.ALL_FORMATS, source: new m.BufferSource(raw) });
    const sink = new m.CanvasSink(await input.getPrimaryVideoTrack());
    return (${words})((await sink.getCanvas(1)).canvas);
  })()`)) as typeof first;
  expect(Math.abs(made.w - first.w)).toBeLessThanOrEqual(2);
  expect(Math.abs(made.h - first.h)).toBeLessThanOrEqual(2);
  expect(made.ink / first.ink).toBeCloseTo(1, 1);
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
