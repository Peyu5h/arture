import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

const BUNDLE = resolve("node_modules/mediabunny/dist/bundles/mediabunny.min.cjs");

declare const Mediabunny: typeof import("mediabunny");

// one guest per worker: a fresh anonymous sign-in per test trips the auth rate limit
const test = base.extend<object, { guest: string }>({
  guest: [
    async ({ playwright }, use, info) => {
      const baseURL = info.project.use.baseURL;
      const file = join(info.project.outputDir, `captions-guest-${info.workerIndex}.json`);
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

// four seconds of dark footage with a tone from 0.5 to 1.5 and from 2.5 to 3.5
async function footage(page: Page) {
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
    for (let i = 0; i < wave.length; i++)
      if (Math.abs(((i / 48_000) % 2) - 1) < 0.5) wave[i] = Math.sin(i / 20) * 0.3;
    await audio.add(sound);
    ctx.fillStyle = "#204060";
    ctx.fillRect(0, 0, 640, 360);
    for (let i = 0; i < 120; i++) await video.add(i / 30, 1 / 30);
    await out.finalize();
    let s = "";
    for (const b of new Uint8Array(target.buffer!)) s += String.fromCharCode(b);
    return btoa(s);
  });
  return { name: "talk.mp4", mimeType: "video/mp4", buffer: Buffer.from(data, "base64") };
}

// as other programs write it: a mark at the start, windows line ends, no empty line at the end
const SRT = [
  "\ufeff1",
  "00:00:00,000 --> 00:00:01,000",
  "Nobody tells you",
  "",
  "2",
  "00:00:01,000 --> 00:00:02,500",
  "how <i>quiet</i> it is",
  "",
  "3",
  "00:00:02,500 --> 00:00:04,000",
  "the first morning",
].join("\r\n");

const lines = (page: Page) => page.getByRole("list", { name: "Captions" }).getByRole("textbox");
const onTrack = (page: Page) => page.locator("[data-clip][data-type=caption]");
const toStart = async (page: Page) => {
  await page.locator("[data-ruler]").click({ position: { x: 2, y: 10 } });
  await page.keyboard.press("Home");
};

async function open(page: Page) {
  await page.goto(`/app/v/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await expect(page.getByText("Start with a clip")).toBeVisible();
  await page.getByLabel("Choose media to import").setInputFiles(await footage(page));
  await expect(page.locator("[data-clip]")).toHaveCount(1);
  await page.getByRole("button", { name: "Captions", exact: true }).click();
}
async function withFile(page: Page) {
  await open(page);
  const file = { name: "talk.srt", mimeType: "", buffer: Buffer.from(SRT) };
  await page.getByLabel("Choose a subtitle file").setInputFiles(file);
  await expect(lines(page)).toHaveText([
    "Nobody tells you",
    "how quiet it is",
    "the first morning",
  ]);
}

async function saved(page: Page, as: string) {
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: as }).click();
  return readFileSync(await (await file).path(), "utf8");
}
// "seconds word" for each word of a vtt
const said = (vtt: string) =>
  vtt
    .split("\n\n")
    .slice(1)
    .flatMap((cue) => {
      const [time, text] = cue.trim().split("\n");
      const at = (s: string) => Number(s.slice(-6));
      return text!.split(" ").map((w) => {
        const [, stamp, word] = /^(?:<([\d:.]+)>)?(.*)$/.exec(w)!;
        return `${at(stamp ?? time!.split(" ")[0]!).toFixed(2)} ${word}`;
      });
    });

test("a subtitle file is opened, edited word by word and saved again", async ({ page }) => {
  await withFile(page);
  await expect(onTrack(page)).toHaveCount(3);
  await expect(page.locator("[data-length]")).toHaveText(/00:04:00/);
  const before = said(await saved(page, "Save as VTT"));

  // another word in the middle: the words around it are still said when they were
  await lines(page)
    .nth(1)
    .dblclick({ position: { x: 45, y: 10 } });
  await page.keyboard.insertText("silent");
  await expect(onTrack(page).nth(1)).toHaveAttribute("aria-label", /how silent it is/);
  await lines(page).nth(1).blur();
  const after = said(await saved(page, "Save as VTT"));
  expect(after).toEqual(before.map((w) => w.replace("quiet", "silent")));
  expect(await saved(page, "Save as SRT")).toContain(
    "2\n00:00:01,000 --> 00:00:02,500\nhow silent it is\n",
  );
  await page.keyboard.press("Control+z");
  await expect(lines(page).nth(1)).toHaveText("how quiet it is");
});

test("enter splits a line, backspace joins it, and a word is a place to jump to", async ({
  page,
}) => {
  await withFile(page);
  const time = page.locator("[data-time]");
  await lines(page)
    .nth(1)
    .click({ position: { x: 60, y: 10 } });
  await expect(time).toHaveText(/00:01:1\d/);
  await page.keyboard.press("Home");
  for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(lines(page)).toHaveText([
    "Nobody tells you",
    "how quiet",
    "it is",
    "the first morning",
  ]);
  await expect(lines(page).nth(2)).toBeFocused();
  await page.keyboard.press("Backspace");
  await expect(lines(page)).toHaveCount(3);
  await expect(lines(page).nth(1)).toHaveText("how quiet it is");
  // the caret stays where the two met
  await page.keyboard.insertText("still ");
  await expect(lines(page).nth(1)).toHaveText("how quiet still it is");
  await page.keyboard.press("Escape");
  await expect(onTrack(page).nth(1)).toHaveAttribute("aria-label", /how quiet still it is/);

  // the word being said is marked in the list as the playhead passes
  await toStart(page);
  const marked = () =>
    page.evaluate(() => [...(CSS.highlights.get("caption-spoken") ?? [])].map(String).join());
  await expect.poll(marked).toBe("Nobody");
  for (let i = 0; i < 15; i++) await page.keyboard.press("ArrowRight");
  await expect.poll(marked).toBe("tells");
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await expect.poll(marked).toBe("morning");
});

test("words are found and replaced, times shifted, and lines made shorter", async ({ page }) => {
  await withFile(page);
  await page.getByRole("button", { name: "Find and replace" }).click();
  await page.getByLabel("Find", { exact: true }).fill("IT");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").getByText("1 of 1")).toBeVisible();
  await expect(page.locator("[data-time]")).toHaveText(/00:01:00/);
  await page.getByLabel("Replace with").fill("everything");
  await page.getByRole("button", { name: "Replace all" }).click();
  await expect(lines(page).nth(1)).toHaveText("how quiet everything is");

  await page.getByRole("button", { name: "Shift the times" }).click();
  await page.getByLabel("Only those after the playhead").check();
  await page.getByRole("button", { name: "Earlier" }).click();
  await expect(page.getByText("Nothing was changed")).toBeVisible();
  await page.getByRole("button", { name: "Later" }).click();
  await page.keyboard.press("Escape");
  expect(await saved(page, "Save as SRT")).toContain("00:00:01,200 --> 00:00:02,700\nhow quiet");

  await page.getByRole("button", { name: "Line length" }).click();
  await page.getByRole("slider", { name: "Letters" }).fill("12");
  await page.keyboard.press("Escape");
  await expect.poll(() => lines(page).count()).toBeGreaterThan(4);
  for (const text of await lines(page).allTextContents()) expect(text.length).toBeLessThan(13);
});

test("a number typed for one caption never goes to the next", async ({ page }) => {
  await withFile(page);
  const out = page.getByLabel("Fade out, in seconds");
  const pick = (n: number) => onTrack(page).nth(n).click();
  await pick(0);
  await out.fill("0.3");
  await page.keyboard.press("Enter");
  await pick(1);
  await expect(out).toHaveValue("0");
  await out.fill("0.2");
  await pick(2);
  await expect(out).toHaveValue("0");
  await pick(1);
  await expect(out).toHaveValue("0.2");
});

test("typed words land where there is sound", async ({ page }) => {
  await open(page);
  await page.getByLabel("What is said").fill("One two three. Four five six.");
  await page.getByRole("button", { name: "Place the words" }).click();
  await expect(lines(page)).toHaveCount(2);
  const at = said(await saved(page, "Save as VTT")).map((w) => w.split(" "));
  const sound = (w: string) => Number(at.find(([, x]) => x === w)![0]);
  expect(sound("One")).toBeCloseTo(0.5, 0);
  expect(sound("three.")).toBeLessThan(1.5);
  expect(sound("Four")).toBeGreaterThan(2.4);
  expect(sound("six.")).toBeLessThan(3.5);
});

test("captions are carried on the stage together, or one on its own", async ({ page }) => {
  await withFile(page);
  const box = page.locator("[data-caption]");
  const place = async () => (await box.boundingBox())!.y;
  const carry = async (by: number) => {
    const b = (await box.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + by, { steps: 5 });
    await page.mouse.up();
  };
  const line = (n: number) =>
    page
      .getByRole("button", { name: /^Go to/ })
      .nth(n)
      .click();
  await line(0);
  const low = await place();
  await carry(-120);
  expect(await place()).toBeCloseTo(low - 120, -1);
  await line(2);
  expect(await place()).toBeCloseTo(low - 120, -1);

  await page.getByLabel("Only this line has its own place").check();
  await carry(80);
  expect(await place()).toBeCloseTo(low - 40, -1);
  await line(0);
  expect(await place()).toBeCloseTo(low - 120, -1);
  // twice on the words opens them for writing
  await page.getByRole("button", { name: "Close panel" }).click();
  await box.dblclick();
  await expect(lines(page).first()).toBeFocused();
});

test("the export shows the captions the preview shows", async ({ page }) => {
  test.setTimeout(150_000);
  await withFile(page);
  await page.getByRole("radio", { name: "Marker" }).check({ force: true });
  await page.getByLabel("Text size").fill("110");
  await page.keyboard.press("Enter");
  await page.getByRole("radio", { name: "Middle", exact: true }).click();
  await expect(page.locator("[data-caption]")).toBeVisible();

  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("radio", { name: "720p" }).click();
  const file = page.waitForEvent("download", { timeout: 110_000 });
  await page.getByRole("button", { name: "Export MP4" }).click();
  const bytes = readFileSync(await (await file).path()).toString("base64");
  await page.keyboard.press("Escape");

  // in the middle of a word each: a box in the wrong place or the wrong word would show
  const FRAMES = [5, 15, 25, 36, 60, 70, 82, 110];
  const frames = await page.evaluate(
    async ({ b64, at }) => {
      const m = Mediabunny;
      const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const input = new m.Input({ formats: m.ALL_FORMATS, source: new m.BufferSource(raw) });
      const track = (await input.getPrimaryVideoTrack())!;
      const sink = new m.CanvasSink(track, { width: 320 });
      const small = (c: CanvasImageSource) => {
        const ctx = new OffscreenCanvas(320, 180).getContext("2d")!;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(c, 0, 0, 320, 180);
        return ctx.getImageData(0, 60, 320, 60).data;
      };
      const made = new Map<number, Uint8ClampedArray>();
      for (const f of at) made.set(f, small((await sink.getCanvas((f + 0.5) / 30))!.canvas));
      Object.assign(window, {
        far: (f: number) => {
          const [a, b] = [
            small(document.querySelector("canvas[aria-label=Preview]")!),
            made.get(f)!,
          ];
          return a.reduce((sum, v, i) => sum + Math.abs(v - b[i]!), 0) / a.length;
        },
      });
      return (await track.computePacketStats()).packetCount;
    },
    { b64: bytes, at: FRAMES },
  );
  expect(frames).toBe(120);
  await toStart(page);
  let now = 0;
  for (const f of FRAMES) {
    for (; now < f; now++) await page.keyboard.press("ArrowRight");
    const far = (g: number) =>
      page.evaluate((g) => (window as unknown as { far: (f: number) => number }).far(g), g);
    await expect.poll(() => far(f), { message: `frame ${f}` }).toBeLessThan(4);
    for (const other of FRAMES) if (other !== f) expect(await far(other)).toBeGreaterThan(4);
  }
});

test("speech becomes captions when the agent can hear", async ({ page, request }) => {
  const { agentHost } = (await (await request.get("/api/config")).json()) as {
    agentHost: string | null;
  };
  const asked = agentHost
    ? await request.get(`http://${agentHost}/transcribe`).catch(() => null)
    : null;
  const ready = asked?.ok() && ((await asked.json()) as { ready: boolean }).ready;
  await open(page);
  if (!ready) {
    // servers without it say so, and the other ways are there
    await expect(page.getByText("Automatic captions are not set up here")).toBeVisible();
    await expect(page.getByRole("button", { name: "Open SRT or VTT" })).toBeEnabled();
    return;
  }
  const write = page.getByRole("button", { name: "Write what is said" });
  // one that never answers can be stopped, and leaves nothing behind
  await page.route("**/transcribe?*", () => {});
  await write.click();
  await expect(page.getByRole("progressbar", { name: "Making captions" })).toBeVisible();
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(write).toBeVisible();
  await expect(onTrack(page)).toHaveCount(0);
  await page.unroute("**/transcribe?*");

  await write.click();
  await expect(lines(page).first()).toHaveText(/^Scripted words, not speech\./);
  // the scripted service says a word every 0.4 seconds
  const at = said(await saved(page, "Save as VTT"));
  expect(at.slice(0, 3)).toEqual(["0.00 Scripted", "0.40 words,", "0.80 not"]);
  expect(at).toHaveLength(10);
});

test("a server without a speech service says so", async ({ page }) => {
  await page.route("**/api/config", (r) => r.fulfill({ json: { ok: true, agentHost: null } }));
  await open(page);
  await expect(page.getByText("Automatic captions are not set up here")).toBeVisible();
});

for (const scheme of ["light", "dark"] as const)
  test(`no accessibility failures in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.addInitScript((m) => localStorage.setItem("theme", m), scheme);
    const check = async () => {
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      const where = (v: (typeof r.violations)[number]) =>
        `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`;
      expect(r.violations.map(where)).toEqual([]);
    };
    await open(page);
    await check();
    const file = { name: "talk.srt", mimeType: "", buffer: Buffer.from(SRT) };
    await page.getByLabel("Choose a subtitle file").setInputFiles(file);
    await expect(lines(page)).toHaveCount(3);
    await page.getByRole("button", { name: "Find and replace" }).click();
    await page.getByLabel("Find", { exact: true }).fill("quiet");
    await check();
  });
