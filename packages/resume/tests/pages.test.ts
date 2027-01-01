import { describe, expect, it } from "vitest";
import { DESIGNS, type Laid, LOOK, layOut, type Piece, type Resume, textOf } from "../src";
import { SAMPLES, sampleOf } from "../src/samples";
import { bitsOf, measureFor, pdfOf } from "./kit";

const words = (l: Laid) =>
  l.pages.flatMap((p) =>
    p.pieces.filter((x): x is Extract<Piece, { t: "text" }> => x.t === "text"),
  );
const squeeze = (s: string) => s.replace(/[\s•·,|–:-]/g, "").toLowerCase();
const long: Resume = {
  ...sampleOf("software-engineer")!.resume,
  sections: [1, 2, 3].flatMap((n) =>
    sampleOf("software-engineer")!.resume.sections.map((s) => ({ ...s, id: `${s.id}${n}` })),
  ),
  look: LOOK,
};

describe.each(DESIGNS)("the design %s", (design) => {
  it("keeps every word of every sample on the paper, and no line on top of another", async () => {
    for (const { resume } of SAMPLES) {
      const r = { ...resume, look: { ...resume.look, design, color: null } };
      const laid = layOut(r, await measureFor(r));
      const all = words(laid);
      for (const w of all) {
        expect(w.x).toBeGreaterThan(20);
        expect(w.x + w.w).toBeLessThan(laid.w - 20);
        expect(w.y).toBeLessThan(laid.h - 20);
      }
      const drawn = squeeze(all.map((w) => w.text).join(""));
      for (const line of textOf(r).split("\n"))
        for (const part of line.split(/, | · |: /)) expect(drawn).toContain(squeeze(part));
      for (const p of laid.pages) {
        const on = p.pieces.filter((x) => x.t === "text");
        on.forEach((a, i) => {
          for (const b of on.slice(i + 1)) {
            const apart =
              a.x + a.w <= b.x + 0.5 || b.x + b.w <= a.x + 0.5 || Math.abs(a.y - b.y) > 7;
            if (!apart) expect.fail(`"${a.text}" touches "${b.text}"`);
          }
        });
      }
    }
  });

  it("breaks a long one over pages without leaving a title alone at the foot of one", async () => {
    const r = { ...long, look: { ...LOOK, design } };
    const laid = layOut(r, await measureFor(r));
    expect(laid.pages.length).toBeGreaterThan(1);
    const titles = new Set(r.sections.map((s) => s.title.toLowerCase()));
    for (const p of laid.pages.slice(0, -1)) {
      const on = p.pieces.filter((x) => x.t === "text" && x.ref);
      const low = Math.max(...on.map((x) => (x.t === "text" ? x.y : 0)));
      const last = on
        .filter((x) => x.t === "text" && x.y === low)
        .map((x) => (x.t === "text" ? x.text : ""));
      expect(titles.has(last.join("").toLowerCase())).toBe(false);
    }
  });

  it("fits what nearly fits on one page", async () => {
    const r = {
      ...sampleOf("lawyer")!.resume,
      look: { ...LOOK, design, onePage: true, size: 1.1 },
    };
    expect(layOut(r, await measureFor(r)).pages).toHaveLength(1);
  });
});

describe("the pdf", () => {
  it("has words that can be read out of it, in order, with links", async () => {
    const { bytes } = await pdfOf(sampleOf("office")!.resume);
    const text = (await bitsOf(bytes))
      .flat()
      .map((b) => b.text)
      .join("");
    expect(squeeze(text)).toBe(squeeze(textOf(sampleOf("office")!.resume).replace(/^- /gm, "")));
    expect(Buffer.from(bytes).length).toBeLessThan(60_000);
  });

  it("writes names in other letters", async () => {
    const r = { ...sampleOf("chef")!.resume };
    const person = { ...r.person, name: "Łukasz Şahin Παπάς", place: "Москва" };
    const { bytes } = await pdfOf({ ...r, person });
    const text = (await bitsOf(bytes))
      .flat()
      .map((b) => b.text)
      .join("");
    expect(text).toContain("Łukasz Şahin Παπάς");
    expect(text).toContain("Москва");
  });
});
