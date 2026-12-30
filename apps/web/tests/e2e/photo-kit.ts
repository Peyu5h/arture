import { expect, type Page } from "@playwright/test";

// a photo made in the page: sky over grass with a dark spot in the grass
export async function photo(page: Page, name = "field.png", [w, h] = [600, 400]) {
  const data = await page.evaluate(
    async ([w, h]) => {
      const canvas = new OffscreenCanvas(w!, h!);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#3b82d6";
      ctx.fillRect(0, 0, w!, h!);
      ctx.fillStyle = "#4f9a3c";
      ctx.fillRect(0, h! / 2, w!, h! / 2);
      ctx.fillStyle = "#1a1208";
      ctx.beginPath();
      ctx.arc(w! / 4, h! * 0.75, 12, 0, Math.PI * 2);
      ctx.fill();
      const blob = await canvas.convertToBlob();
      return btoa(String.fromCharCode(...new Uint8Array(await blob.arrayBuffer())));
    },
    [w, h],
  );
  return { name, mimeType: "image/png", buffer: Buffer.from(data, "base64") };
}

export const layers = (page: Page) =>
  page.getByRole("region", { name: "Layers" }).getByRole("listitem");
export const ready = (page: Page) =>
  expect(page.locator("[data-stage] canvas")).toHaveAttribute("data-ready", "true");

export async function openPhoto(page: Page, size?: [number, number]) {
  await page.goto(`/app/p/e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  await expect(page.getByRole("button", { name: /Choose a photo/ })).toBeVisible();
  await page.getByLabel("Choose pictures").setInputFiles(await photo(page, "field.png", size));
  await expect(layers(page)).toHaveCount(1);
  await ready(page);
}

// where a part of the picture is on the page, 0 to 1 across and down; the picture is fitted
export async function spot(page: Page, x: number, y: number, [w, h]: number[] = [600, 400]) {
  const box = (await page.locator("[data-stage]").boundingBox())!;
  const room = Math.min(40, box.width * 0.06);
  const k = Math.min((box.width - room * 2) / w!, (box.height - room * 2) / h!, 1);
  return [
    box.x + box.width / 2 + (x - 0.5) * w! * k,
    box.y + box.height / 2 + (y - 0.5) * h! * k,
  ] as const;
}
export async function stroke(page: Page, ...spots: [number, number][]) {
  const [first, ...more] = await Promise.all(spots.map(([x, y]) => spot(page, x, y)));
  await page.mouse.move(...first!);
  await page.mouse.down();
  for (const s of more) await page.mouse.move(...s, { steps: 8 });
  await page.mouse.up();
}

// the colour that is seen there, as [r, g, b]
export async function seen(page: Page, x: number, y: number, size?: [number, number]) {
  const [px, py] = await spot(page, x, y, size);
  // out of the way, so that its ring is not looked at
  await page.mouse.move(5, 5);
  const clip = { x: Math.round(px), y: Math.round(py), width: 1, height: 1 };
  const png = (await page.screenshot({ clip })).toString("base64");
  return page.evaluate(async (png) => {
    const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    const ctx = new OffscreenCanvas(1, 1).getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  }, png);
}
export const SKY = [59, 130, 214];
export const GRASS = [79, 154, 60];
export const near = (a: number[], b: readonly number[], most = 6) =>
  a.every((v, i) => Math.abs(v - b[i]!) <= most);
export const shows = (page: Page, at: [number, number], colour: readonly number[], most?: number) =>
  expect.poll(async () => near(await seen(page, ...at), colour, most)).toBe(true);
