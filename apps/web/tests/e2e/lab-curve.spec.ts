import { inflateSync } from "node:zlib";
import { expect, test } from "@playwright/test";

type Out = { errors?: unknown[]; image?: string; issues?: { message: string }[] };

// words over the top of a circle and under its bottom, on a page that goes from red to blue
const words = (id: string, text: string, curve: number, color: string) => ({
  op: "create",
  id: `tmp_${id}`,
  type: "text",
  parentId: "",
  props: { text, font: "Anton", color, curve, fit: true, x: 100, y: 100, w: 800, h: 800 },
});
const ARC = words("a", "HARBOUR LIGHTS", 170, "#ffffff");
const SMILE = words("b", "OPEN LATE", -110, "#00ff00");

test.beforeEach(async ({ page }) => {
  await page.goto("/app/_design/lab");
  await page.locator("html[data-lab=ready]").waitFor({ state: "attached" });
  const errors = await page.evaluate(
    async (ops) => {
      const lab = window.lab!;
      const p = lab.start(1000, 1000, "#ffffff");
      const background = { colors: ["#ff0000", "#0000ff"], angle: 90 };
      const r = (await lab.tool("apply_ops", {
        label: "t",
        ops: [
          { op: "update", id: p, props: { background } },
          ...ops.map((o) => ({ ...o, parentId: p })),
        ],
      })) as Out;
      return r.errors;
    },
    [ARC, SMILE],
  );
  expect(errors).toEqual([]);
});

for (const view of ["look", "svg"] as const)
  test(`a page's gradient and words round a circle are in the ${view}`, async ({ page }) => {
    const px = await page.evaluate(async (view) => {
      const lab = window.lab!;
      const img = new Image();
      img.src = view === "svg" ? await lab.file("svg") : ((await lab.look()) as Out).image!;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = c.height = 1000;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0, 1000, 1000);
      const { data } = ctx.getImageData(0, 0, 1000, 1000);
      const at = (x: number, y: number) => [...data.slice((y * 1000 + x) * 4).slice(0, 3)];
      // where the ink of each line is, as degrees clockwise from the top and as a distance
      const spread = (is: (r: number, g: number, b: number) => boolean) => {
        const out = { from: 999, to: -999, near: 999, far: 0, ink: 0 };
        for (let i = 0; i < data.length; i += 4) {
          if (!is(data[i]!, data[i + 1]!, data[i + 2]!)) continue;
          const [dx, dy] = [((i / 4) % 1000) - 500, Math.floor(i / 4000) - 500];
          const turn = (Math.atan2(dx, -dy) * 180) / Math.PI;
          const far = Math.hypot(dx, dy);
          out.from = Math.min(out.from, turn);
          out.to = Math.max(out.to, turn);
          out.near = Math.min(out.near, far);
          out.far = Math.max(out.far, far);
          out.ink++;
        }
        return out;
      };
      return {
        left: at(4, 20),
        middle: at(500, 500),
        right: at(995, 20),
        arc: spread((r, g, b) => r > 235 && g > 235 && b > 235),
        smile: spread((r, g, b) => r < 60 && g > 220 && b < 60),
      };
    }, view);
    const near = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]!) < 16);
    expect(near(px.left, [254, 0, 1]), `left ${px.left}`).toBe(true);
    expect(near(px.middle, [128, 0, 128]), `middle ${px.middle}`).toBe(true);
    expect(near(px.right, [1, 0, 254]), `right ${px.right}`).toBe(true);
    // 170 degrees of the top, as much on either side
    expect(px.arc.ink).toBeGreaterThan(5000);
    expect(px.arc.from).toBeGreaterThan(-90);
    expect(px.arc.from).toBeLessThan(-78);
    expect(px.arc.to).toBeGreaterThan(78);
    expect(px.arc.to).toBeLessThan(90);
    // both lines stay in the ring that fills the box, and out of its middle
    expect(px.smile.ink).toBeGreaterThan(5000);
    for (const { near, far } of [px.arc, px.smile]) {
      expect(near).toBeGreaterThan(200);
      expect(far).toBeLessThan(401);
      expect(far).toBeGreaterThan(340);
    }
  });

test("a pdf keeps both as drawing and the words can be searched", async ({ page }) => {
  const url = await page.evaluate(() => window.lab!.file("pdf"));
  const bytes = Buffer.from(url.slice(url.indexOf(",") + 1), "base64");
  const raw = bytes.toString("latin1");
  expect(raw).not.toContain("/Subtype /Image");
  const streams = [...raw.matchAll(/stream\r?\n/g)].flatMap((m) => {
    try {
      return [inflateSync(bytes.subarray(m.index + m[0].length)).toString("latin1")];
    } catch {
      return [];
    }
  });
  const all = streams.join("\n");
  expect(all).toMatch(/\/Ground sh\b/);
  const said = [...all.matchAll(/<([0-9a-f]+)>\s*Tj/gi)].map((m) =>
    Buffer.from(m[1]!, "hex").toString("latin1"),
  );
  expect(said).toEqual(expect.arrayContaining(["HARBOUR LIGHTS", "OPEN LATE"]));
});
