import { expect, test } from "@playwright/test";

type Out = { ok: boolean; errors?: unknown[]; image?: string };

// a 200 by 200 photo, left half red and right half blue, so tones and masks can be read back
const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100" height="200" fill="#ff0000"/><rect x="100" width="100" height="200" fill="#0000ff"/></svg>')}`;

test.beforeEach(async ({ page }) => {
  await page.goto("/app/_design/lab");
  await page.locator("html[data-lab=ready]").waitFor({ state: "attached" });
});

for (const [view, name] of [
  ["look", "are drawn"],
  ["svg", "survive an svg export"],
] as const)
  test(`blends, masks, photo tones and outlined type ${name}`, async ({ page }) => {
    const px = await page.evaluate(
      async ({ photo, view }) => {
        const lab = window.lab!;
        const p = lab.start(1000, 1000, "#ffffff");
        const box = { w: 400, h: 400 };
        const make = (id: string, type: string, props: object) => ({
          op: "create",
          id: `tmp_${id}`,
          type,
          parentId: p,
          props: { ...box, ...props },
        });
        const r = (await lab.tool("apply_ops", {
          label: "t",
          ops: [
            make("photo", "image", { x: 0, y: 0, asset: photo, mask: "circle" }),
            make("gray", "image", { x: 500, y: 0, asset: photo, adjust: { gray: 1 } }),
            make("yellow", "rect", { x: 0, y: 500, fill: "#ffff00" }),
            make("cyan", "rect", { x: 0, y: 500, fill: "#00ffff", blend: "multiply" }),
            make("type", "text", {
              x: 500,
              y: 500,
              text: "I",
              font: "Archivo Black",
              size: 380,
              color: "#00000000",
              stroke: { color: "#ff00ff", width: 20 },
            }),
          ],
        })) as Out;
        const img = new Image();
        img.src = view === "svg" ? await lab.file("svg") : ((await lab.look()) as Out).image!;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = c.height = 1000;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(img, 0, 0, 1000, 1000);
        const at = (x: number, y: number) => [...ctx.getImageData(x, y, 1, 1).data].slice(0, 3);
        const strip = ctx.getImageData(500, 700, 400, 1).data;
        let pink = 0;
        for (let i = 0; i < strip.length; i += 4)
          if (strip[i]! > 200 && strip[i + 1]! < 90 && strip[i + 2]! > 200) pink++;
        return {
          errors: r.errors,
          corner: at(8, 8),
          left: at(100, 200),
          right: at(300, 200),
          gray: at(600, 200),
          mixed: at(200, 700),
          pink,
        };
      },
      { photo: PHOTO, view },
    );
    const near = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]!) < 24);
    expect(px.errors).toEqual([]);
    expect(near(px.corner, [255, 255, 255]), `mask corner ${px.corner}`).toBe(true);
    expect(near(px.left, [255, 0, 0]), `photo ${px.left}`).toBe(true);
    expect(near(px.right, [0, 0, 255]), `photo ${px.right}`).toBe(true);
    expect(Math.max(...px.gray) - Math.min(...px.gray), `gray ${px.gray}`).toBeLessThan(12);
    expect(near(px.mixed, [0, 255, 0]), `multiply ${px.mixed}`).toBe(true);
    // two edges of the letter, not a filled bar
    expect(px.pink).toBeGreaterThan(20);
    expect(px.pink).toBeLessThan(80);
  });

test("the checker follows the outline of a drawn hill, not its box", async ({ page }) => {
  const said = await page.evaluate(async () => {
    const lab = window.lab!;
    const p = lab.start(1000, 1000, "#ffffff");
    const line = (id: string, x: number, text: string) => ({
      op: "create",
      id: `tmp_${id}`,
      type: "text",
      parentId: p,
      text,
      props: { name: id, x, y: 520, w: 320, h: 40, size: 28, color: "#111111" },
    });
    const hill = {
      op: "create",
      id: "tmp_hill",
      type: "path",
      parentId: p,
      // a slope that is high on the right and nearly flat on the left
      props: {
        x: 0,
        y: 400,
        w: 1000,
        h: 600,
        d: "M0 95 L100 0 L100 100 L0 100 Z",
        viewBox: [100, 100],
        fill: "#224466",
        name: "hill",
      },
    };
    const ops = [line("left", 60, "Every Thursday"), line("right", 640, "Doors at dusk"), hill];
    await lab.tool("apply_ops", { label: "t", ops });
    const { issues } = (await lab.look()) as { issues: { severity: string; message: string }[] };
    return issues.filter((i) => i.severity === "error").map((i) => i.message);
  });
  expect(said).toEqual([expect.stringMatching(/^hill covers \d+% of right$/)]);
});

// stripes darker and lighter than the red type on them, like the spines of a shelf of books
const SHELF = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">${Array.from({ length: 40 }, (_, i) => `<rect x="${i * 5}" width="5" height="200" fill="${i % 2 ? "#f2ead8" : "#1a1410"}"/>`).join("")}</svg>`)}`;

test("a headline over a busy photo is hard to read, unless it is outlined", async ({ page }) => {
  const said = await page.evaluate(async (photo) => {
    const lab = window.lab!;
    const p = lab.start(1000, 1000, "#f2ead8");
    const line = (id: string, y: number, props = {}) => ({
      op: "create",
      id: `tmp_${id}`,
      type: "text",
      parentId: p,
      text: id,
      props: { x: 60, y, w: 800, h: 140, size: 120, color: "#c8381c", ...props },
    });
    const shelf = { x: 0, y: 0, w: 1000, h: 640, asset: photo };
    const ops = [
      { op: "create", id: "tmp_photo", type: "image", parentId: p, props: shelf },
      line("on books", 60),
      line("outlined", 360, { stroke: { color: "#ffffff", width: 14 } }),
      line("on paper", 760),
    ];
    await lab.tool("apply_ops", { label: "t", ops });
    const { issues } = (await lab.look()) as { issues: { severity: string; message: string }[] };
    return issues.flatMap((i) => (i.message.includes("hard to read") ? [i.message] : []));
  }, SHELF);
  expect(said).toEqual([expect.stringMatching(/^"on books" is hard to read/)]);
});

test("a look measures type against the photo really behind it", async ({ page }) => {
  const said = await page.evaluate(async (photo) => {
    const lab = window.lab!;
    const p = lab.start(1000, 1000, "#ffffff");
    const line = (id: string, x: number) => ({
      op: "create",
      id: `tmp_${id}`,
      type: "text",
      parentId: p,
      text: id,
      props: { x, y: 480, w: 300, h: 60, size: 48, color: "#0a0a50" },
    });
    const back = { x: 0, y: 0, w: 1000, h: 1000, asset: photo };
    // see-through, so nothing is covered, but the letters under it all but vanish
    const veil = { x: 0, y: 760, w: 500, h: 140, fill: "#ffffffe6" };
    const ops = [
      { op: "create", id: "tmp_photo", type: "image", parentId: p, props: back },
      line("on red", 60),
      line("on blue", 620),
      {
        ...line("veiled", 60),
        props: { x: 60, y: 800, w: 300, h: 60, size: 48, color: "#0a0a50" },
      },
      { op: "create", id: "tmp_veil", type: "rect", parentId: p, props: veil },
    ];
    await lab.tool("apply_ops", { label: "t", ops });
    const { issues } = (await lab.look()) as { issues: { severity: string; message: string }[] };
    return issues.filter((i) => i.severity === "error").map((i) => i.message);
  }, PHOTO);
  expect(said).toEqual([
    expect.stringMatching(/^"on blue" is hard to read/),
    expect.stringMatching(/^"veiled" is hard to read/),
  ]);
});

test("a look sees tilted and tight letters run into each other", async ({ page }) => {
  const said = await page.evaluate(async () => {
    const lab = window.lab!;
    const p = lab.start(1000, 1000, "#ffffff");
    const line = (id: string, x: number, y: number, more = {}) => ({
      op: "create",
      id: `tmp_${id}`,
      type: "text",
      parentId: p,
      text: id,
      props: { x, y, w: 460, h: 110, size: 90, color: "#0a0a50", ...more },
    });
    const ops = [
      line("OFF", 100, 100, { rotation: -8 }),
      line("ALL", 130, 130, { rotation: -8 }),
      // the boxes overlap by a descender's room, the letters do not
      line("NEAR", 100, 500),
      line("MISS", 100, 580),
      line("GHOST", 560, 800, { opacity: 0.2 }),
      line("CLEAR", 560, 800),
    ];
    await lab.tool("apply_ops", { label: "t", ops });
    const { issues } = (await lab.look()) as { issues: { severity: string; message: string }[] };
    return issues.filter((i) => i.message.includes("run into")).map((i) => i.message);
  });
  expect(said).toEqual([expect.stringMatching(/"ALL" run into "OFF"/)]);
});

test("flipped photos and drawings are mirrored on the page and in every export", async ({
  page,
}) => {
  const seen = await page.evaluate(async (photo) => {
    const lab = window.lab!;
    const p = lab.start(1000, 1000, "#ffffff");
    const box = { y: 0, w: 400, h: 400, flip: "horizontal" };
    const make = (id: string, type: string, props: object) => ({
      op: "create",
      id,
      type,
      parentId: p,
      props: { ...box, ...props },
    });
    // a quarter of its box: top left, so mirrored both ways it is bottom right
    const corner = { d: "M0 0H50V50H0Z", viewBox: [100, 100], fill: "#00aa00" };
    const ops = [
      make("tmp_photo", "image", { x: 0, asset: photo }),
      make("tmp_path", "path", { x: 500, flip: "xy", ...corner }),
    ];
    const r = (await lab.tool("apply_ops", { label: "t", ops })) as { errors: unknown[] };
    const read = async (src: string) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = c.height = 1000;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0, 1000, 1000);
      const at = (x: number, y: number) =>
        [...ctx.getImageData(x, y, 1, 1).data]
          .slice(0, 3)
          .map((v) => (v > 120 ? 1 : 0))
          .join("");
      return [at(100, 200), at(300, 200), at(600, 100), at(800, 300)];
    };
    return {
      errors: r.errors,
      look: await read(((await lab.look()) as { image: string }).image),
      svg: await read(await lab.file("svg")),
    };
  }, PHOTO);
  const mirrored = ["001", "100", "111", "010"];
  expect(seen).toEqual({ errors: [], look: mirrored, svg: mirrored });
});

test("a look shows every page of the work, and one page or layer by name", async ({ page }) => {
  const seen = await page.evaluate(async () => {
    const lab = window.lab!;
    const p = lab.start(1000, 1000, "#ffffff");
    const sheet = (id: string) => ({ op: "create", id, type: "page", props: {} });
    const line = (id: string, parentId: string) => ({
      op: "create",
      id,
      type: "text",
      parentId,
      text: "Hello",
      props: { x: 100, y: 100, w: 600, h: 200, size: 160, color: "#0a0a50" },
    });
    await lab.tool("apply_ops", { label: "t", ops: [line("theirs", p)] });
    const ops = [sheet("tmp_2"), sheet("tmp_3"), line("tmp_a", "tmp_2")];
    const { ids } = (await lab.tool("apply_ops", { label: "t", ops })) as {
      ids: Record<string, string>;
    };
    const size = async (id?: string) => {
      const r = (await lab.look({ mine: new Set(Object.values(ids)) }, { id })) as {
        image: string;
        pages?: string[];
        issues?: { id: string; message: string }[];
      };
      const img = new Image();
      img.src = r.image;
      await img.decode();
      const empty = r.issues?.filter((i) => i.message.includes("empty")).map((i) => i.id);
      return { wide: img.width / img.height > 1.5, pages: r.pages, empty };
    };
    return { ids, all: await size(), two: await size("tmp_2"), layer: await size("tmp_a") };
  });
  const pages = [seen.ids.tmp_2, seen.ids.tmp_3];
  // the page the user already had is not part of the work
  expect(seen.all).toEqual({ wide: true, pages, empty: [seen.ids.tmp_3] });
  expect(seen.two).toEqual({ wide: false, pages, empty: [seen.ids.tmp_3] });
  expect(seen.layer.pages).toBeUndefined();
});

test("a look sees type jammed against the edge of a box or a photo", async ({ page }) => {
  const said = await page.evaluate(async (photo) => {
    const lab = window.lab!;
    const p = lab.start(1000, 1000, "#ffffff");
    const make = (id: string, type: string, props: object, more = {}) => ({
      op: "create",
      id: `tmp_${id}`,
      type,
      parentId: p,
      props,
      ...more,
    });
    const line = (text: string, x: number, y: number) =>
      make(text, "text", { x, y, w: 340, h: 60, size: 48, color: "#0a0a50" }, { text });
    const badge = (id: string, y: number) =>
      make(id, "rect", { x: 100, y, w: 380, h: 90, fill: "#ffd27a", name: id });
    const ops = [
      badge("badge", 100),
      line("FLUSH", 100, 115),
      badge("roomy", 300),
      line("PADDED", 130, 315),
      make("photo", "image", { x: 600, y: 500, w: 400, h: 500, asset: photo, name: "photo" }),
      line("TOUCH", 440, 600),
      line("APART", 300, 700),
      // laid over the edge on purpose
      line("ACROSS", 520, 800),
    ];
    await lab.tool("apply_ops", { label: "t", ops });
    const { issues } = (await lab.look()) as { issues: { severity: string; message: string }[] };
    return issues.flatMap((i) => (i.message.includes("jammed") ? [i.message] : []));
  }, PHOTO);
  expect(said).toEqual([
    expect.stringMatching(/^"FLUSH" is jammed against the left edge of badge/),
    expect.stringMatching(/^"TOUCH" is jammed against the left edge of photo/),
  ]);
});

test("a look sees two facts on one line that read as a single phrase", async ({ page }) => {
  await page.goto("/app/_design/lab");
  await page.locator("html[data-lab=ready]").waitFor({ state: "attached" });
  const said = await page.evaluate(async () => {
    const lab = window.lab!;
    const p = lab.start(1000, 1000);
    const pair = (y: number, [a, b]: [string, string], x: number, color = "#0a0a50") =>
      [a, b].map((text, i) => ({
        op: "create",
        id: `tmp_${y}_${i}`,
        type: "text",
        parentId: p,
        text,
        props: { x: i ? x : 60, y, w: 420, h: 70, size: 50, color: i ? color : "#0a0a50" },
      }));
    const ops = [
      ...pair(100, ["8 to 1", "Mill Square"], 205),
      ...pair(300, ["8 to 2", "Oak Square"], 500),
      ...pair(500, ["Open air", "film night"], 270, "#d02020"),
      ...pair(700, ["$", "89"], 95),
    ];
    await lab.tool("apply_ops", { label: "t", ops });
    const { issues } = (await lab.look()) as { issues: { message: string }[] };
    return issues.filter((i) => i.message.includes("one phrase")).map((i) => i.message);
  });
  expect(said).toEqual([expect.stringMatching(/"8 to 1" and "Mill Square"/)]);
});

test("a look sees turned type that the edge of the page cuts through", async ({ page }) => {
  await page.goto("/app/_design/lab");
  await page.locator("html[data-lab=ready]").waitFor({ state: "attached" });
  const said = await page.evaluate(async () => {
    const lab = window.lab!;
    const p = lab.start(1000, 1000);
    const line = (text: string, props: object) => ({
      op: "create",
      id: `tmp_${text.replaceAll(" ", "_")}`,
      type: "text",
      parentId: p,
      text,
      props: { w: 300, h: 100, size: 100, color: "#0a0a50", ...props },
    });
    // the boxes say all three are on the page; the first is not, once it is turned
    const ops = [
      line("8 TO 1", { x: 690, y: 300, h: 420, rotation: 90 }),
      line("INSIDE", { x: 200, y: 300, h: 100, rotation: 90 }),
      line("NEAR THE EDGE", { x: 0, y: 880, w: 1000 }),
    ];
    await lab.tool("apply_ops", { label: "t", ops });
    const { issues } = (await lab.look()) as { issues: { message: string }[] };
    return issues.filter((i) => i.message.includes("cut off")).map((i) => i.message);
  });
  expect(said).toEqual([expect.stringMatching(/letters of "8 TO 1" are cut off/)]);
});
