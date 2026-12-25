import { describe, expect, it } from "vitest";
import { baselineIn, named } from "@/editor/export/pptx-text";
import { node, off, open, PX, page, type Raw, run } from "./open";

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

  it("writes mixed rows as they are read, brackets and all", async () => {
    // the step between the rows differs, so they go in one by one
    const { slide } = await text([
      run("سوق Night Market (اليوم) كل Friday و Sunday مساء "),
      run("في iPhone 15 Pro (جديد)", { size: 60 }),
    ]);
    const said = [...slide.matchAll(/<a:t>(.*?)<\/a:t>/g)].map((m) => m[1]).join("");
    // the space where a row breaks is dropped
    expect(said.replaceAll(" ", "")).toBe(
      "سوقNightMarket(اليوم)كلFridayوSundayمساءفيiPhone15Pro(جديد)",
    );
    expect(slide.match(/<a:p>/g)!.length).toBeGreaterThan(1);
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

  it("keeps lines within what the format takes", async () => {
    const { slide } = await text([run("A", { size: 3000 })], { h: 3600, w: 3000 });
    expect(slide).toContain('<a:spcPts val="158400"/>');
    // still where the canvas has it: (3600 + 0.65 * 3000) / 2 from the top of the layer
    const y = Number(/<a:off x="\d+" y="(-?\d+)"/.exec(slide)![1]) / PX;
    expect(y + baselineIn(2112, 3000, 750)).toBeCloseTo(200 + 2775, 0);
  });
});
