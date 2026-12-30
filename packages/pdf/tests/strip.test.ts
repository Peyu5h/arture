import { PDFDocument, StandardFonts } from "@cantoo/pdf-lib";
import { describe, expect, it } from "vitest";
import { type Gone, Mismatch, strip } from "../src/strip";
import { readPage } from "./read";

// a page written by hand, so every way of placing a string is there
async function paged(content: string, forms: Record<string, string> = {}) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([400, 300]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  await font.embed();
  const { context } = doc;
  const fonts = context.obj({ F: font.ref });
  const made = Object.entries(forms).map(([name, body]) => {
    const dict = { Type: "XObject", Subtype: "Form", BBox: [0, 0, 400, 300] };
    const form = context.stream(body, dict);
    form.dict.set(context.obj("Resources"), context.obj({ Font: fonts }));
    return [name, context.register(form)] as const;
  });
  page.node.set(
    context.obj("Resources"),
    context.obj({ Font: fonts, XObject: Object.fromEntries(made) }),
  );
  page.node.set(context.obj("Contents"), context.register(context.stream(content)));
  return doc.save();
}

async function without(bytes: Uint8Array, pick: (text: string) => boolean) {
  const { said } = await readPage(bytes);
  const gone = said.filter((s) => pick(s.text)).map((s): Gone => [s.n, s.room]);
  const doc = await PDFDocument.load(bytes);
  strip(doc.getPage(0), gone, said.length);
  return doc.save();
}

const places = async (bytes: Uint8Array) =>
  Object.fromEntries(
    (await readPage(bytes)).said
      .filter((s) => s.text.trim())
      .map((s) => [s.text, [Math.round(s.x * 10) / 10, Math.round(s.y * 10) / 10]]),
  );

describe("taking strings out of a page", () => {
  const content = `q 1 0 0 1 10 20 cm BT /F 12 Tf 14 TL 1 0 0 1 30 200 Tm
    (one \\(1\\)) Tj ( two) Tj T* [(th) -300 (ree)] TJ 0.5 Tc (four) ' 1 0.2 (five six) " ( seven) Tj ET Q
    % (not said) Tj
    /P <</A [(x) 1]>> BDC BT /F 10 Tf 50 60 Td <6869> Tj ET EMC`;

  it("reads them in their places", async () => {
    const all = await places(await paged(content));
    expect(Object.keys(all)).toEqual([
      "one (1)",
      " two",
      "th ree",
      "four",
      "five six",
      " seven",
      "hi",
    ]);
    expect(all["one (1)"]).toEqual([40, 80]);
    expect(all.hi).toEqual([50, 240]);
  });

  it.each(["one (1)", "th ree", "four", "five six", "hi"])(
    "leaves the rest where it was: %s",
    async (gone) => {
      const bytes = await paged(content);
      const before = await places(bytes);
      const after = await places(await without(bytes, (t) => t === gone));
      delete before[gone];
      expect(after).toEqual(before);
    },
  );

  it("reaches into drawings, also nested ones, and leaves other uses of them alone", async () => {
    const said = "BT /F 12 Tf 20 100 Td (inside) Tj ET";
    const bytes = await paged("BT /F 12 Tf 20 200 Td (outside) Tj ET /A Do /B Do", {
      A: said,
      B: said.replace("inside", "beside"),
    });
    const out = await without(bytes, (t) => t === "inside");
    expect(Object.keys(await places(out))).toEqual(["outside", "beside"]);
  });

  it("is not fooled by a picture that holds letters", async () => {
    const bytes = await paged(
      "q 10 0 0 10 0 0 cm BI /W 2 /H 2 /BPC 8 /CS /G ID (a EI Q\nEI Q BT /F 12 Tf 20 200 Td (after) Tj ET",
    );
    expect(Object.keys(await places(await without(bytes, () => false)))).toEqual(["after"]);
    const { said } = await readPage(bytes);
    expect(said).toHaveLength(1);
  });

  it("refuses a page that reads differently", async () => {
    const bytes = await paged("BT /F 12 Tf 20 200 Td (a) Tj ET");
    const doc = await PDFDocument.load(bytes);
    expect(() => strip(doc.getPage(0), [[0, 1]], 2)).toThrow(Mismatch);
  });
});

describe("lines", () => {
  it("joins strings on one baseline and keeps columns apart", async () => {
    const bytes = await paged(
      `BT /F 12 Tf 20 200 Td (Total) Tj 32 0 Td (due) Tj 200 0 Td (42.00) Tj ET
       BT /F 7 Tf 73 205 Td (2) Tj ET BT /F 12 Tf 0 1 -1 0 300 50 Tm (up the side) Tj ET`,
    );
    const { lines } = await readPage(bytes);
    expect(lines.map((l) => l.text)).toEqual(["Total due2", "42.00", "up the side"]);
    expect(lines[2]!.angle).toBe(-90);
  });
});
