import { describe, expect, it } from "vitest";
import { node, off, open, page, RED } from "./open";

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

  it("keeps hidden slides hidden and how a slide comes on", async () => {
    const { file } = await open(
      page("p1"),
      page("p2", 1080, 1080, { skipped: true, transition: "push" }),
    );
    expect(file("ppt/slides/slide1.xml")).not.toMatch(/show=|p:transition/);
    expect(file("ppt/slides/slide2.xml")).toMatch(
      /<p:sld [^>]*show="0">.*<\/p:clrMapOvr><p:transition><p:push dir="l"\/><\/p:transition><\/p:sld>/,
    );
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
