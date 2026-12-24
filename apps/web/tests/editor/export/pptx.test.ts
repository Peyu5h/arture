import type { DocStore } from "@arture/engine";
import { Node } from "@arture/schema";
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { pptxFile } from "@/editor/export/pptx";
import type { Picture, Tools } from "@/editor/export/pptx-pictures";
import { baselineIn, named } from "@/editor/export/pptx-text";

const PX = 9525;
const RED = [{ t: "solid", color: "#ff0000" }];
type Raw = Record<string, unknown>;
const page = (id: string, w = 1920, h = 1080, more: Raw = {}) => ({
  ...Node.parse({ id, type: "page", parentId: null, index: id, x: 0, y: 0, w, h }),
  ...more,
});
const node = (id: string, type: string, parentId: string, props: Raw) =>
  Node.parse({ id, type, parentId, index: id, name: id, x: 0, y: 0, w: 100, h: 100, ...props });
const run = (text: string, more: Raw = {}) => ({
  text,
  font: "Inter",
  weight: 400,
  size: 40,
  color: "#112233",
  ...more,
});

function storeOf(nodes: unknown[]) {
  const all = nodes as Node[];
  const kids = (id: string) => all.filter((n) => n.parentId === id).map((n) => n.id);
  const get = (id: string) => all.find((n) => n.id === id);
  const descendants = (id: string): string[] => kids(id).flatMap((k) => [k, ...descendants(k)]);
  const absolute = (id: string) => {
    let [x, y, cur] = [0, 0, get(id)];
    for (; cur && cur.type !== "page"; cur = get(cur.parentId!)) [x, y] = [x + cur.x, y + cur.y];
    return { x, y, page: cur };
  };
  return { get, childIds: kids, descendants, absolute } as unknown as DocStore;
}

// every letter is half as wide as it is tall, 0.9 above the line and 0.25 below it
const ctx = {
  font: "",
  letterSpacing: "0px",
  measureText(s: string) {
    const size = Number(/([\d.]+)px/.exec(this.font)?.[1]);
    return {
      width: s.length * (size / 2 + Number.parseFloat(this.letterSpacing)),
      fontBoundingBoxAscent: size * 0.9,
      fontBoundingBoxDescent: size * 0.25,
    };
  },
};
const picture = (): Picture => ({ bytes: new Uint8Array([1, 2, 3]), type: "png" });
const photo = picture();
const tools: Tools = {
  measure: ctx as unknown as CanvasRenderingContext2D,
  descent: (r) => r.size * 0.25,
  weights: async (r) => (r.font === "Anton" ? [400, 400] : [100, 900]),
  photo: async (n) => (n.asset === "gone" ? null : { picture: photo, w: 400, h: 200 }),
  layer: async (_, frame) => ({
    picture: picture(),
    box: frame ? { x: 1, y: 2, w: 3, h: 4 } : { x: -10, y: -10, w: 120, h: 120 },
  }),
  mixed: async () => ({ picture: picture(), box: { x: 200, y: 300, w: 50, h: 60 } }),
  fills: (n) => (n.name === "odd" ? null : n.name === "apart" ? "apart" : "whole"),
};

async function open(...nodes: unknown[]) {
  const pages = (nodes as Node[]).filter((n) => n.type === "page").map((n) => n.id);
  const zip = unzipSync(await pptxFile(storeOf(nodes), pages, "Q&A", tools));
  const file = (name: string) => strFromU8(zip[name]!);
  return { zip, file, slide: file("ppt/slides/slide1.xml") };
}
const off = (x: number, y: number, w: number, h: number) =>
  `<a:off x="${Math.round(x * PX)}" y="${Math.round(y * PX)}"/><a:ext cx="${Math.round(w * PX)}" cy="${Math.round(h * PX)}"/>`;

describe("the file", () => {
  it("has a slide per page and nothing that points nowhere", async () => {
    const image = node("i", "image", "p1", { asset: "a" });
    const { zip, file } = await open(
      page("p1", 1920, 1080, { notes: "Say <hi>\nthen go" }),
      image,
      page("p2"),
    );
    expect(file("ppt/presentation.xml")).toContain('<p:sldSz cx="18288000" cy="10287000"/>');
    expect(Object.keys(zip).filter((f) => /slides\/slide\d+\.xml$/.test(f))).toHaveLength(2);
    for (const name of Object.keys(zip).filter((f) => f.endsWith(".rels"))) {
      const from = new URL(name.replace("_rels/", ""), "http://x/");
      for (const [, target] of file(name).matchAll(/Target="([^"]+)"/g))
        expect(zip).toHaveProperty([new URL(target!, from).pathname.slice(1)]);
    }
    for (const name of Object.keys(zip).filter((f) => /^(ppt|docProps).*\.xml$/.test(f)))
      expect(file("[Content_Types].xml")).toContain(`PartName="/${name}"`);
    expect(file("docProps/core.xml")).toContain("<dc:title>Q&amp;A</dc:title>");
    expect(file("ppt/notesSlides/notesSlide1.xml")).toContain("<a:t>Say &lt;hi&gt;</a:t>");
    expect(zip).not.toHaveProperty(["ppt/notesSlides/notesSlide2.xml"]);
  });

  it("fits a page of another shape into the first one's slide", async () => {
    const { file } = await open(
      page("p1"),
      page("p2", 540, 540),
      node("e", "ellipse", "p2", { fills: RED }),
    );
    // twice the size, in the middle
    expect(file("ppt/slides/slide2.xml")).toContain(off(420, 0, 200, 200));
  });

  it("takes a gradient as the page's background", async () => {
    const stops = [
      { o: 0, c: "#ff0000" },
      { o: 1, c: "#0000ff80" },
    ];
    const { slide } = await open(
      page("p", 1000, 1000, { background: { t: "linear", angle: 180, stops } }),
    );
    expect(slide).toMatch(
      /<p:bgPr><a:gradFill.*<a:gs pos="100000"><a:srgbClr val="0000FF"><a:alpha val="50196"\/>.*<a:lin ang="5400000"/,
    );
  });
});

describe("text", () => {
  const text = (runs: unknown[], more: Raw = {}) =>
    open(page("p"), node("t", "text", "p", { x: 100, y: 200, w: 600, h: 48, runs, ...more }));

  it("is a real text box with its type", async () => {
    const { slide } = await text([
      run("Fish & ", { weight: 700, spacing: 4 }),
      run("chips", { weight: 800, italic: true, color: "#11223380" }),
    ]);
    expect(slide).toContain('<p:cNvSpPr txBox="1"/>');
    expect(slide).toContain('lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:noAutofit/>');
    expect(slide).toMatch(
      /sz="3000" b="1" spc="300".*?<a:latin typeface="Inter"\/>.*?<a:t>Fish &amp; <\/a:t>/,
    );
    expect(slide).toMatch(
      /sz="3000" i="1".*?<a:alpha val="50196"\/>.*?<a:latin typeface="Inter ExtraBold"\/>.*?<a:t>chips<\/a:t>/,
    );
  });

  it("puts the baseline where the canvas has it", async () => {
    // a 48px line: the canvas has its baseline at (48 + 0.65 * 40) / 2, powerpoint at three quarters
    const { slide } = await text([run("One line")]);
    expect(slide).toContain('<a:spcPts val="3600"/>');
    expect(slide).toContain(off(100, 200 + 37 - 36, 600, 48));
    expect(baselineIn(48, 40, 10)).toBe(36);
    expect(baselineIn(40, 40, 8)).toBe(32);
    expect(baselineIn(32, 40, 10)).toBe(24);
  });

  it("never wraps a line that does not wrap here, and keeps a paragraph that does whole", async () => {
    expect((await text([run("One line")])).slide).toContain('wrap="none"');
    const { slide } = await text([run("some words that need more than one line to fit")]);
    expect(slide).toContain('wrap="square"');
    expect(slide.match(/<a:p>/g)).toHaveLength(1);
    // the widest line is 30 letters of 20px; the box leaves it room but not for another word
    const w = Number(/<a:ext cx="(\d+)"/.exec(slide)![1]) / PX;
    expect(w).toBeGreaterThan(600);
    expect(w).toBeLessThan(630);
  });

  it("keeps the steps between paragraphs of different sizes", async () => {
    const { slide } = await text([run("Big\n", { size: 100 }), run("small")], { lineHeight: 2 });
    const spaces = [
      ...slide.matchAll(
        /<a:lnSpc><a:spcPts val="(\d+)"\/><\/a:lnSpc><a:spcBef><a:spcPts val="(\d+)"/g,
      ),
    ];
    const [[, h1], [, h2, before]] = spaces.map((m) => m.map(Number)) as [number[], number[]];
    const first = 0.75 * h1!;
    // canvas: 200px and 80px lines with baselines at 132.5 and 200 + 53
    expect((h1! + before! + 0.75 * h2! - first) / 75).toBeCloseTo(120.5, 0);
  });

  it("aligns and turns about the layer's own middle", async () => {
    const { slide } = await text([run("Hi")], {
      align: "right",
      valign: "middle",
      h: 148,
      rotation: 90,
    });
    expect(slide).toContain('algn="r"');
    expect(slide).toContain('anchor="ctr"');
    // one pixel lower in the layer is one to the left once it is turned
    expect(slide).toContain(`<a:xfrm rot="5400000">${off(99, 250, 600, 48)}`);
  });

  it("draws curved words as a picture that still says them", async () => {
    const t = { ...node("t", "text", "p", { runs: [run("Round")] }), curve: 90 };
    const { slide } = await open(page("p"), t);
    expect(slide).toContain('descr="Round"');
    expect(slide).not.toContain("<a:t>");
  });

  it("names weights the way office does", () => {
    expect(named("Inter", 700, [100, 900])).toEqual({ typeface: "Inter", bold: true });
    expect(named("Inter", 600, [100, 900])).toEqual({ typeface: "Inter SemiBold", bold: false });
    expect(named("Caveat", 900, [400, 700])).toEqual({ typeface: "Caveat", bold: true });
    expect(named("Anton", 800, [400, 400])).toEqual({ typeface: "Anton", bold: true });
    expect(named("Arial", 500, null)).toEqual({ typeface: "Arial", bold: false });
  });
});

describe("shapes and pictures", () => {
  it("keeps corners, lines, dashes and shadows", async () => {
    const { slide } = await open(
      page("p"),
      node("r", "rect", "p", {
        w: 200,
        radius: 25,
        opacity: 0.5,
        fills: RED,
        strokes: [{ paint: { t: "solid", color: "#000000" }, width: 4, dash: [8, 4] }],
        effects: [{ t: "shadow", x: 0, y: 10, blur: 20, color: "#000000" }],
      }),
    );
    expect(slide).toContain('prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 25000"/>');
    expect(slide).toContain('<a:srgbClr val="FF0000"><a:alpha val="50000"/>');
    expect(slide).toContain('<a:ln w="38100" cap="flat">');
    expect(slide).toContain('<a:ds d="200000" sp="100000"/>');
    expect(slide).toContain('blurRad="190500" dist="95250" dir="5400000"');
  });

  it("writes drawings as freeforms, or a picture when the fill rule cannot be said", async () => {
    const d = "M0 0H50V50H0Z M10 10H20V20Z";
    const path = (name: string) => node(name, "path", "p", { d, viewBox: [50, 50], fills: RED });
    const one = (await open(page("p"), path("whole"))).slide;
    expect(one).toContain(
      '<a:path w="952500" h="952500"><a:moveTo><a:pt x="0" y="0"/></a:moveTo><a:lnTo><a:pt x="952500" y="0"/>',
    );
    expect(one.match(/<a:path /g)).toHaveLength(1);
    expect((await open(page("p"), path("apart"))).slide.match(/<a:path /g)).toHaveLength(2);
    expect((await open(page("p"), path("odd"))).slide).toContain("<p:pic>");
  });

  it("crops, masks and mirrors photos, and shares the file", async () => {
    const { slide, zip } = await open(
      page("p"),
      node("a", "image", "p", { asset: "a", fit: "crop", flip: "x" }),
      node("b", "image", "p", { asset: "a", fit: "crop", mask: "M0 0L100 0L50 100Z" }),
      node("c", "image", "p", { asset: "a", fit: "fit" }),
      node("d", "image", "p", { asset: "gone" }),
    );
    expect(slide).toContain('<a:xfrm flipH="1">');
    expect(slide).toContain('<a:srcRect l="25000" t="0" r="25000" b="0"/>');
    expect(slide).toContain("<a:custGeom>");
    expect(slide).toContain(off(0, 25, 100, 50));
    expect(slide).toContain("E5E5E5");
    expect(Object.keys(zip).filter((f) => f.includes("media"))).toHaveLength(1);
  });

  it("nests groups, and flattens only what a frame cuts or what mixes", async () => {
    const { slide } = await open(
      page("p"),
      node("g", "group", "p", { x: 100, y: 200, w: 300, h: 300, rotation: 30, opacity: 0.5 }),
      node("in", "rect", "g", { x: 10, y: 20, fills: RED, opacity: 0.5 }),
      node("f", "frame", "p", { x: 600, y: 200, w: 300, h: 300, fills: RED }),
      node("cut", "ellipse", "f", { x: -50, fills: RED }),
      node("fine", "ellipse", "f", { x: 50, fills: RED }),
      node("h", "group", "p", { x: 150, y: 250, w: 100, h: 100 }),
      node("mix", "rect", "h", { fills: RED, blend: "multiply" }),
    );
    expect(slide).toContain(
      `<a:xfrm rot="1800000">${off(100, 200, 300, 300)}<a:chOff x="0" y="0"/>`,
    );
    expect(slide).toContain(off(10, 20, 100, 100));
    expect(slide).toContain('<a:alpha val="25000"/>');
    expect(slide).toMatch(/<p:pic>[^>]*><p:cNvPr id="\d+" name="cut"/);
    expect(slide).toMatch(/<p:sp><p:nvSpPr><p:cNvPr id="\d+" name="fine"/);
    // drawn from the page, placed in the group
    expect(slide).toContain(off(50, 50, 50, 60));
  });
});
