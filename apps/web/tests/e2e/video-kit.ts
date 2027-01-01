import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export const BUNDLE = resolve("node_modules/mediabunny/dist/bundles/mediabunny.min.cjs");

declare const Mediabunny: typeof import("mediabunny");

// four seconds of footage made in the page: a bar that moves across and a tone
export async function footage(page: Page, name = "beach.mp4", colour = "#2060c0") {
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

export const clips = (page: Page) => page.locator("[data-clip]");
export const seconds = async (page: Page) => {
  const [m, s, f] = (await page.locator("[data-time]").textContent())!.split(":").map(Number);
  return m! * 60 + s! + f! / 30;
};
export const picture = (page: Page) =>
  page.getByLabel("Preview").evaluate((c) => (c as HTMLCanvasElement).toDataURL("image/jpeg", 0.5));

export async function open(page: Page) {
  await page.goto(`/app/v/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await expect(page.getByText("Start with a clip")).toBeVisible();
}

export async function start(page: Page) {
  await open(page);
  await page.getByLabel("Choose media to import").setInputFiles(await footage(page));
  await expect(clips(page)).toHaveCount(1);
  await expect(clips(page).first()).toHaveAttribute("aria-label", /beach\.mp4/);
}

// waits until all that was written so far is on the disk, by writing after it
export const saved = (page: Page) =>
  page.evaluate(
    (name) =>
      new Promise<void>((resolve, reject) => {
        const r = indexedDB.open(name);
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction("updates", "readwrite");
          tx.objectStore("updates").count();
          tx.oncomplete = () => {
            r.result.close();
            resolve();
          };
        };
      }),
    `arture:doc:${page.url().split("/").at(-1)}`,
  );

// a second of it is enough to look at in an export
export async function oneSecond(page: Page) {
  await page.locator("[data-stage]").focus();
  // the arrows would move what is chosen
  await page.keyboard.press("Escape");
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("w");
  await expect(page.locator("[data-length]")).toHaveText(/00:01:00/);
}

// the colour in the middle of a part of the preview, 0 to 1 across and down
export const colourAt = (page: Page, x: number, y: number) =>
  page.getByLabel("Preview").evaluate(
    (c, at) => {
      const canvas = c as HTMLCanvasElement;
      const px = [Math.floor(canvas.width * at.x), Math.floor(canvas.height * at.y)] as const;
      const [r, g, b] = canvas.getContext("2d")!.getImageData(...px, 1, 1).data;
      return r! + g! + b! < 60 ? "black" : r! > b! ? "red" : "blue";
    },
    { x, y },
  );

export async function exported(page: Page) {
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("radio", { name: "720p" }).click();
  const saved = page.waitForEvent("download", { timeout: 110_000 });
  await page.getByRole("button", { name: "Export MP4" }).click();
  const bytes = readFileSync(await (await saved).path()).toString("base64");
  await page.keyboard.press("Escape");
  return bytes;
}

// reads frames of an export, to hold the preview against with `far`
export const keepFrames = (page: Page, b64: string, at: number[]) =>
  page.evaluate(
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
    },
    { b64, at },
  );
export const far = (page: Page, frame: number) =>
  page.evaluate((f) => (window as unknown as { far: (f: number) => number }).far(f), frame);

// which frame of the footage is up, by where its bar is
export const shown = (page: Page) =>
  page.getByLabel("Preview").evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const row = c.getContext("2d")!.getImageData(0, c.height >> 1, c.width, 1).data;
    let [sum, n] = [0, 0];
    for (let x = 0; x < c.width; x++) if (row[x * 4]! > 160) [sum, n] = [sum + x, n + 1];
    return n ? Math.round((((sum / n) * 640) / c.width - 20) / 5) : -1;
  });
export async function at(page: Page, frame: number) {
  await page.locator("[data-stage]").focus();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Home");
  for (let i = 0; i < Math.floor(frame / 30); i++) await page.keyboard.press("Shift+ArrowRight");
  for (let i = 0; i < frame % 30; i++) await page.keyboard.press("ArrowRight");
}

// nothing serious is wrong for a screen reader or a keyboard in these parts of the page
export async function accessible(page: Page, parts: string[], first?: () => Promise<void>) {
  for (const theme of ["dark", "light"]) {
    await page.getByRole("radio", { name: theme }).click();
    await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));
    await first?.();
    // colours halfway through a fade are not the ones to judge
    await page.waitForFunction(() =>
      document.getAnimations().every((a) => a.effect?.getTiming().iterations === Infinity),
    );
    let axe = new AxeBuilder({ page });
    for (const part of parts) axe = axe.include(part);
    const { violations } = await axe.analyze();
    const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${theme} ${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
    if (first) await page.keyboard.press("Escape");
  }
}
