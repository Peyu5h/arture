import { inflateSync } from "node:zlib";
import { expect, test } from "@playwright/test";

test("dashed lines are dashed on the canvas, in the svg and in the pdf", async ({ page }) => {
  await page.goto("/app/_design/lab");
  await page.locator("html[data-lab=ready]").waitFor({ state: "attached" });
  const got = await page.evaluate(async () => {
    const lab = window.lab!;
    const parentId = lab.start(1000, 400, "#ffffff");
    const stroke = { color: "#000000", width: 20, dash: [50, 50] };
    const at = { x: 0, w: 1000 };
    let n = 0;
    const make = (type: string, props: object) => ({
      op: "create",
      id: `tmp_${n++}`,
      type,
      parentId,
      props: { ...at, ...props },
    });
    await lab.tool("apply_ops", {
      label: "dashes",
      ops: [
        make("line", { y: 100, h: 0, stroke }),
        make("rect", { y: 200, h: 100, stroke }),
        make("line", { y: 350, h: 0, stroke: { ...stroke, dash: undefined } }),
      ],
    });
    // how often a row of pixels goes from white to black
    const starts = async (src: string) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement("canvas");
      Object.assign(c, { width: 1000, height: 400 });
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0, 1000, 400);
      return [100, 200, 350].map((y) => {
        const row = ctx.getImageData(0, y, 1000, 1).data;
        const ink = Array.from({ length: 1000 }, (_, x) => row[x * 4]! < 128);
        return ink.filter((on, x) => on && !ink[x - 1]).length;
      });
    };
    const { image } = (await lab.look()) as { image: string };
    return [await starts(image), await starts(await lab.file("svg")), await lab.file("pdf")];
  });
  const [look, svg, pdf] = got as [number[], number[], string];
  // the side of the rectangle starts with a dash too
  expect(look).toEqual([10, 11, 1]);
  expect(svg).toEqual(look);
  const bytes = Buffer.from(pdf.slice(pdf.indexOf(",") + 1), "base64");
  const drawing = [...bytes.toString("latin1").matchAll(/stream\r?\n/g)].flatMap((m) => {
    try {
      return [inflateSync(bytes.subarray(m.index + m[0].length)).toString("latin1")];
    } catch {
      return [];
    }
  });
  expect(drawing.join("\n").match(/\[50 50\] 0 d/g)).toHaveLength(2);
});
