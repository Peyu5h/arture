import { expect, type Page } from "@playwright/test";
import { test } from "./settings-open";

const CLOUD = "https://res.cloudinary.com/demo/image/upload";
const KEPT = `${CLOUD}/v1/arture/u/w/a.png`;
const MADE = `${CLOUD}/s--abcdefgh--/c_limit,h_2000,w_2000/e_background_removal/v1/arture/u/w/a.webp`;

// 300 by 200: a red square in the middle, on green or on nothing
const picture = (page: Page, back: string | null) =>
  page.evaluate(async (back) => {
    const c = new OffscreenCanvas(300, 200);
    const g = c.getContext("2d")!;
    if (back) {
      g.fillStyle = back;
      g.fillRect(0, 0, 300, 200);
    }
    g.fillStyle = "#ff0000";
    g.fillRect(100, 50, 100, 100);
    const b = await c.convertToBlob({ type: "image/png" });
    return [...new Uint8Array(await b.arrayBuffer())];
  }, back);

// how much of the canvas is red and how much green, and the middle of the red
const seen = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("canvas[aria-label='Design canvas']")!;
    const { data } = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
    let [red, green, x, y] = [0, 0, 0, 0];
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
      if (g > 200 && r < 60 && b < 60) green++;
      if (r < 200 || g > 60 || b > 60) continue;
      red++;
      x += (i / 4) % c.width;
      y += Math.floor(i / 4 / c.width);
    }
    return { red, green, x: Math.round(x / red), y: Math.round(y / red) };
  });

// a design with one photo in it, and a cloud that is only pretend
async function start(page: Page, answer: () => object) {
  await page.goto(`/app/d/e2e-photo-${Date.now()}`);
  await expect(page.getByText("Saved on this device")).toBeVisible();
  const [whole, cut] = [await picture(page, "#00ff00"), await picture(page, null)];
  const asset = { id: "a", url: KEPT, sha256: "0".repeat(64), mime: "image/png", bytes: 1 };
  const kept = { ...asset, width: 300, height: 200, name: "a", createdAt: "" };
  await page.route("**/api/uploads/sign", (r) =>
    r.fulfill({ json: { ok: true, done: true, asset: kept } }),
  );
  const asked: unknown[] = [];
  await page.route("**/api/images/edit", (r) => {
    asked.push(r.request().postDataJSON());
    return r.fulfill({ json: answer() });
  });
  const headers = { "access-control-allow-origin": "*" };
  const png = (bytes: number[]) => ({
    headers,
    contentType: "image/png",
    body: Buffer.from(bytes),
  });
  await page.route(KEPT, (r) => r.fulfill(png(whole)));
  let polls = 0;
  await page.route(MADE, (r) =>
    polls++ ? r.fulfill(png(cut)) : r.fulfill({ status: 423, headers }),
  );
  await page.getByRole("button", { name: "Uploads" }).click();
  await page
    .getByLabel("Choose images to upload")
    .setInputFiles({ name: "square.png", mimeType: "image/png", buffer: Buffer.from(whole) });
  const inspector = page.getByLabel("Inspector");
  await expect(inspector.getByRole("heading", { name: "square" })).toBeVisible();
  await expect.poll(async () => (await seen(page)).green).toBeGreaterThan(100);
  return { inspector, asked };
}

test("a background comes off in place, and one undo brings it back", async ({ page }) => {
  const { inspector, asked } = await start(page, () => ({ ok: true, url: MADE }));
  const before = await seen(page);
  const width = () => inspector.getByLabel("W", { exact: true }).inputValue();
  const was = Number(await width());
  const cut = inspector.getByRole("button", { name: "Remove background" });
  await cut.click();
  await expect(inspector.getByText("Removing the background")).toBeVisible();
  await expect(cut).toBeDisabled();
  await expect(inspector.getByText("Background removed.")).toBeVisible({ timeout: 15_000 });
  expect(asked).toEqual([{ url: KEPT, edit: "cutout" }]);
  await expect.poll(async () => (await seen(page)).green).toBeLessThan(before.green * 0.01);
  const after = await seen(page);
  expect(Math.abs(after.x - before.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(1);
  // the same size, give or take the blended pixel round its edge
  expect(Math.abs(Math.sqrt(after.red) - Math.sqrt(before.red))).toBeLessThan(1.5);
  // the layer closes in on the square
  expect(Number(await width())).toBeLessThan(was * 0.4);
  // there is nothing left to remove or to continue
  await expect(cut).toBeDisabled();
  await expect(inspector.getByRole("button", { name: "Expand" })).toBeDisabled();
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(async () => (await seen(page)).green).toBe(before.green);
  await expect.poll(async () => Number(await width())).toBe(was);
  await expect(cut).toBeEnabled();
});

test("the bar by a photo takes its background off, or opens the reason why not", async ({
  page,
}) => {
  let answer: object = { ok: false, error: "Try again later." };
  const { inspector } = await start(page, () => answer);
  await inspector.getByRole("button", { name: "Close settings" }).click();
  const bar = page.getByRole("toolbar", { name: "Selection" });
  const cut = bar.getByRole("button", { name: "Remove background" });
  await cut.click();
  await expect(inspector.getByRole("alert")).toHaveText("Try again later.");
  await inspector.getByRole("button", { name: "Close settings" }).click();
  answer = { ok: true, url: MADE };
  await cut.click();
  await expect(bar.getByText("Removing the background")).toBeVisible();
  // nothing left to remove
  await expect(bar.getByRole("button", { name: "Duplicate" })).toBeVisible();
  await expect(cut).toHaveCount(0);
  await expect(bar.getByText("Removing the background")).toHaveCount(0, { timeout: 15_000 });
  await expect(cut).toHaveCount(0);
  await expect(inspector).toHaveCount(0);
});

test("says why an edit failed, and leaves the photo as it was", async ({ page }) => {
  const error = "You have used today's photo edits. More come tomorrow.";
  const { inspector, asked } = await start(page, () => ({ ok: false, error }));
  const before = await seen(page);
  await inspector.getByRole("button", { name: "Erase", exact: true }).click();
  const it = inspector.getByRole("button", { name: "Erase it" });
  await expect(it).toBeDisabled();
  await inspector.getByLabel("What to erase").fill("red square");
  await it.click();
  await expect(inspector.getByRole("alert")).toHaveText(error);
  expect(asked).toEqual([{ url: KEPT, edit: "erase", what: "red square" }]);
  expect(await seen(page)).toEqual(before);
  await expect(inspector.getByRole("button", { name: "Remove background" })).toBeEnabled();
});

test("sliders show the change while they move and undo in one step", async ({ page }) => {
  const { inspector } = await start(page, () => ({ ok: true, url: MADE }));
  const before = await seen(page);
  const gray = inspector.getByRole("slider", { name: "Black and white" });
  await gray.scrollIntoViewIfNeeded();
  const box = (await gray.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, y, { steps: 4 });
  await page.mouse.move(box.x + box.width, y, { steps: 4 });
  // still held: drawn, not yet written
  await expect.poll(async () => (await seen(page)).green).toBe(0);
  await page.mouse.up();
  await expect(gray).toHaveValue("100");
  await expect.poll(async () => (await seen(page)).green).toBe(0);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(gray).toHaveValue("0");
  await expect.poll(async () => (await seen(page)).green).toBe(before.green);

  const light = inspector.getByRole("slider", { name: "Brightness" });
  await light.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
  await expect(light).toHaveValue("-3");
  await inspector.getByRole("button", { name: "Reset" }).click();
  await expect(light).toHaveValue("0");
});

test("the agent looks at one layer closely, edits its photo and lines things up", async ({
  page,
}) => {
  await page.goto("/app/_design/lab");
  await page.locator("html[data-lab=ready]").waitFor({ state: "attached" });
  const [whole, cut] = [await picture(page, "#00ff00"), await picture(page, null)];
  const headers = { "access-control-allow-origin": "*" };
  const png = (bytes: number[]) => ({
    headers,
    contentType: "image/png",
    body: Buffer.from(bytes),
  });
  await page.route(KEPT, (r) => r.fulfill(png(whole)));
  await page.route(MADE, (r) => r.fulfill(png(cut)));
  await page.route("**/api/images/edit", (r) => r.fulfill({ json: { ok: true, url: MADE } }));

  type Out = {
    ok: boolean;
    errors?: unknown[];
    error?: string;
    ids: Record<string, string>;
    image: string;
    layer?: string;
    photo?: object;
    subject?: object;
    shown?: number[];
  };
  const r = await page.evaluate(async (asset) => {
    const lab = window.lab!;
    const pageId = lab.start(1000, 1000, "#ffffff");
    const tool = (name: string, input: object) => lab.tool(name, input) as Promise<Out>;
    const size = async (o: Out) => {
      const img = new Image();
      img.src = o.image;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      return { w: c.width, h: c.height, corner: [...g.getImageData(4, 4, 1, 1).data].slice(0, 3) };
    };
    const at = { parentId: pageId };
    const made = await tool("apply_ops", {
      label: "t",
      ops: [
        // a square frame shows the middle two thirds of the photo
        {
          op: "create",
          id: "tmp_p",
          type: "image",
          ...at,
          props: { x: 100, y: 100, w: 400, h: 400, asset, fit: "crop" },
        },
        {
          op: "create",
          id: "tmp_t",
          type: "text",
          ...at,
          props: { x: 40, y: 700, w: 600, h: 80, text: "NOISE", font: "Anton", size: 60 },
        },
        { op: "align", ids: ["tmp_t"], x: "right", margin: 50 },
      ],
    });
    const photo = await tool("look", { id: "tmp_p" });
    const text = await tool("look", { id: made.ids.tmp_t! });
    const none = await tool("look", { id: "tmp_nothing" });
    const edited = await tool("edit_photo", { id: "tmp_p", edit: "remove the background" });
    const after = await tool("look", { id: "tmp_p" });
    return {
      errors: made.errors,
      photo: { ...photo, size: await size(photo) },
      text: { ...text, size: await size(text) },
      none,
      edited: { ...edited, size: await size(edited) },
      after: { ...after, size: await size(after) },
      layers: lab.layers() as { type: string; x: number; y: number; w: number; align?: string }[],
    };
  }, KEPT);

  expect(r.errors).toEqual([]);
  // the whole photo, cropped edges and all
  expect(r.photo).toMatchObject({ ok: true, photo: { w: 300, h: 200 }, shown: [0.17, 0, 0.67, 1] });
  expect(r.photo.size).toMatchObject({ w: 300, h: 200 });
  expect(r.photo.size.corner[1]).toBeGreaterThan(230);
  // a layer of the page, many times its size
  expect(r.text.photo).toBeUndefined();
  expect(r.text.size.w).toBeGreaterThan(1000);
  expect(r.none).toMatchObject({ ok: false, error: expect.stringContaining("tmp_nothing") });
  expect(r.edited).toMatchObject({ ok: true, layer: r.photo.layer });
  // the cut-out is shown on grey, with its subject in the middle
  expect(r.after.size.corner.every((v) => Math.abs(v - 128) < 8)).toBe(true);
  expect(r.after.subject).toEqual({ x: 0.5, y: 0.5 });
  const image = r.layers.find((n) => n.type === "image")!;
  // the red square was drawn from 200 to 400
  expect(Math.abs(image.x - 200)).toBeLessThan(6);
  expect(Math.abs(image.w - 200)).toBeLessThan(12);
  const words = r.layers.find((n) => n.type === "text")!;
  expect(words).toMatchObject({ x: 350, align: "right" });
});

test("photos that sit badly are sent back: a white box, a cut-out lost in the page", async ({
  page,
}) => {
  await page.goto("/app/_design/lab");
  await page.locator("html[data-lab=ready]").waitFor({ state: "attached" });
  const [white, green] = [await picture(page, "#ffffff"), await picture(page, "#00ff00")];
  const cut = await picture(page, null);
  const headers = { "access-control-allow-origin": "*" };
  const png = { headers, contentType: "image/png" };
  await page.route(KEPT, (r) => r.fulfill({ ...png, body: Buffer.from(white) }));
  await page.route("**/w/b.png", (r) => r.fulfill({ ...png, body: Buffer.from(green) }));
  await page.route(MADE, (r) => r.fulfill({ ...png, body: Buffer.from(cut) }));
  const r = await page.evaluate(
    async ({ studio, scene, alone }) => {
      const lab = window.lab!;
      const found = async (
        background: string,
        photos: object[],
        about = "white studio",
        request = "",
        theirs = false,
      ) => {
        const pageId = lab.start(1000, 1000, background);
        const ops = photos.map((p, i) => ({
          op: "create",
          id: `tmp_${i}`,
          type: "image",
          parentId: pageId,
          props: { x: 200, y: 200, w: 600, h: 400, asset: studio, name: "Cup", ...p },
        }));
        await lab.tool("apply_ops", { label: "t", ops });
        const { issues } = (await lab.look({ request, ...(theirs && { mine: new Set() }) })) as {
          issues: { message: string }[];
        };
        return issues.filter((i) => i.message.includes(about)).length;
      };
      const small = { w: 200, h: 200 };
      return {
        dark: await found("#121212", [{}]),
        masked: await found("#121212", [{ mask: "circle", rotation: -8 }]),
        paper: await found("#ffffff", [{}]),
        scene: await found("#121212", [{ asset: scene }]),
        half: await found("#121212", [{ x: 0, y: 0, w: 1000, h: 500 }]),
        multiplied: await found("#d4f53c", [{ blend: "multiply" }]),
        shop: await found("#121212", [
          { ...small, x: 100 },
          { ...small, x: 400 },
          { ...small, x: 700 },
        ]),
        empty: await found(
          "#121212",
          [{ asset: alone, fit: "crop", crop: { x: 0, y: 0, zoom: 6 } }],
          "in view",
        ),
        clear: await found("#121212", [{ asset: alone }], "sinks"),
        masked_instead: await found(
          "#ffffff",
          [{ asset: scene, mask: "blob" }],
          "still has it",
          "Cut the cup out of its photo",
        ),
        done: await found("#ffffff", [{ asset: alone }], "still has it", "A mug, cut out"),
        sunk: await found("#e81010", [{ asset: alone, rotation: 10 }], "sinks"),
        large: await found("#121212", [{ asset: alone }], "looks small"),
        little: await found("#121212", [{ asset: alone, ...small }], "looks small"),
        little_theirs: await found(
          "#121212",
          [{ asset: alone, ...small }],
          "looks small",
          "",
          true,
        ),
        little_scene: await found("#121212", [{ asset: scene, ...small }], "looks small"),
      };
    },
    { studio: KEPT, alone: MADE, scene: `${CLOUD}/v1/arture/u/w/b.png` },
  );
  const boxed = { dark: 1, masked: 1, paper: 0, scene: 0, half: 0, multiplied: 0, shop: 0 };
  const hero = { large: 0, little: 1, little_theirs: 0, little_scene: 0 };
  expect(r).toEqual({
    ...boxed,
    ...hero,
    empty: 1,
    clear: 0,
    masked_instead: 1,
    done: 0,
    sunk: 1,
  });
});
