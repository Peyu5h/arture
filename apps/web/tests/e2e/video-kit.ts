import { resolve } from "node:path";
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
