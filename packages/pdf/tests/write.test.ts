import {
  degrees,
  PDFDocument,
  PDFName,
  type PDFPage,
  PDFString,
  StandardFonts,
} from "@cantoo/pdf-lib";
import { OPS } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import type { Gone } from "../src";
import { Locked, type Sheet, unlock, write } from "../src/writer";
import { openPdf, readPage } from "./read";

const PICTURES = [OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintSolidColorImageMask];

type Draw = (page: PDFPage, n: number) => void;

async function made(
  names: string[],
  draw?: Draw,
  after?: (doc: PDFDocument) => void | Promise<void>,
) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  names.forEach((name, n) => {
    const page = doc.addPage([400, 300]);
    page.drawText(name, { x: 40, y: 200, size: 20, font });
    draw?.(page, n);
  });
  await after?.(doc);
  return doc.save({ useObjectStreams: false });
}

const whole = { turn: 0, gone: [] as readonly Gone[], strings: 0 };
const from = (file: string, page: number, more: Partial<Sheet["from"]> = {}): Sheet => ({
  w: 400,
  h: 300,
  from: { ...whole, file, page, ...more },
});

async function words(bytes: Uint8Array) {
  const { numPages } = await openPdf(bytes);
  return Promise.all(
    Array.from({ length: numPages }, async (_, i) => {
      const { lines } = await readPage(bytes, i + 1);
      return lines.map((l) => l.text).join("|");
    }),
  );
}

// everything the file holds, unpacked
async function insides(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes);
  const out: string[] = [];
  const { decodePDFRawStream, PDFRawStream } = await import("@cantoo/pdf-lib");
  for (const [, o] of doc.context.enumerateIndirectObjects()) {
    out.push(o.toString());
    if (o instanceof PDFRawStream)
      try {
        out.push(new TextDecoder("latin1").decode(decodePDFRawStream(o).decode()));
      } catch {
        // a picture, which is not written in words
      }
  }
  return out.join("\n");
}
const hexed = (s: string) =>
  [...s].map((c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")).join("");

describe("making a file", () => {
  it("puts pages of two files in any order, some of them twice, some blank", async () => {
    const files = new Map([
      ["a", await made(["one", "two", "three"])],
      ["b", await made(["other"])],
    ]);
    const sheets = [from("a", 2), from("b", 0), { w: 200, h: 100 }, from("a", 0), from("a", 2)];
    const out = await write({ files, sheets, title: "Joined" });
    expect(await words(out)).toEqual(["three", "other", "", "one", "three"]);
    const doc = await PDFDocument.load(out);
    expect(doc.getTitle()).toBe("Joined");
    expect(doc.getPage(2).getSize()).toEqual({ width: 200, height: 100 });
  });

  it("keeps nothing of a page that was left out, not even through a link to it", async () => {
    const bytes = await made(["kept", "secret"], undefined, (doc) => {
      const Dest = [doc.getPage(1).ref, "Fit"];
      const link = { Type: "Annot", Subtype: "Link", Rect: [0, 0, 9, 9], Dest };
      doc.getPage(0).node.addAnnot(doc.context.register(doc.context.obj(link)));
    });
    for (const main of ["a", "b"]) {
      const files = new Map([
        ["a", bytes],
        ["b", await made(["x", "y"])],
      ]);
      const extra = main === "b" ? [from("b", 0), from("b", 1)] : [];
      const out = await write({ files, sheets: [from("a", 0), ...extra], title: "" });
      expect((await words(out))[0]).toBe("kept");
      expect(await insides(bytes)).toContain(hexed("secret"));
      expect(await insides(out)).not.toContain(hexed("secret"));
    }
  });

  it("takes a changed string out of the file, and leaves it on a second copy of the page", async () => {
    const a = await made(["old words"]);
    const { said } = await readPage(a);
    const gone = said.map((s): Gone => [s.n, s.room]);
    const files = new Map([["a", a]]);
    const changed = from("a", 0, { gone, strings: said.length });
    const one = await write({ files, sheets: [changed], title: "" });
    expect(await words(one)).toEqual([""]);
    expect(await insides(one)).not.toContain(hexed("old words"));
    const two = await write({ files, sheets: [changed, from("a", 0)], title: "" });
    expect(await words(two)).toEqual(["", "old words"]);
  });

  it.each([0, 90, 180, 270])(
    "lays drawings the right way up on a page turned by %i",
    async (turn) => {
      for (const own of [0, 90]) {
        const a = await made(["under"], (page) => {
          page.setRotation(degrees(own));
          page.setCropBox(10, 20, 300, 200);
        });
        const upright = (own + turn) % 180 === 0;
        const [w, h] = upright ? [300, 200] : [200, 300];
        const over = await PDFDocument.create();
        over.addPage([w, h]).drawText("over", { x: 30, y: h - 50, size: 10 });
        const out = await write({
          files: new Map([["a", a]]),
          sheets: [{ ...from("a", 0, { turn }), w, h, over: 0 }],
          drawings: await over.save(),
          title: "",
        });
        const { said } = await readPage(out);
        const s = said.find((x) => x.text === "over")!;
        expect([s.x, s.y, s.angle].map((v) => Math.round(v) + 0)).toEqual([30, 50, 0]);
      }
    },
  );

  it("makes a page with hidden parts a picture, with nothing of the page left", async () => {
    const png = Uint8Array.from(
      atob(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      ),
      (c) => c.charCodeAt(0),
    );
    const a = await made(
      ["secret", "open"],
      (page, n) => {
        const field = page.doc.getForm().createTextField(`f${n}`);
        field.setText(n ? "shown" : "hush");
        field.addToPage(page, { x: 10, y: 10, width: 100, height: 20 });
      },
      // and wherever else a file may say it
      async (doc) => {
        const { context, catalog } = doc;
        const first = context.register(context.obj({ Title: PDFString.of("bookmark hush") }));
        catalog.set(PDFName.of("Outlines"), context.register(context.obj({ First: first })));
        catalog.set(PDFName.of("Metadata"), context.register(context.stream("secret")));
        doc.setSubject("secret");
        await doc.attach(new TextEncoder().encode("secret"), "secret.txt");
      },
    );
    const sheet = { ...from("a", 0), picture: { bytes: png, type: "png" as const } };
    const out = await write({
      files: new Map([["a", a]]),
      sheets: [sheet, from("a", 1)],
      title: "",
    });
    expect(await words(out)).toEqual(["", "open"]);
    const list = await (await (await openPdf(out)).getPage(1)).getOperatorList();
    expect(list.fnArray.some((fn) => PICTURES.includes(fn))).toBe(true);
    const all = await insides(out);
    for (const word of ["secret", "hush"]) {
      expect(all).not.toContain(hexed(word));
      expect(all).not.toContain(word);
    }
    const form = (await PDFDocument.load(out)).getForm();
    expect(form.getFields().map((f) => f.getName())).toEqual(["f1"]);
  });
});

describe("words that are only shapes", () => {
  const said = [
    { text: "Room 9, Zürich", x: 40, y: 60, angle: 0, w: 120, size: 12 },
    { text: "नमस्ते", x: 100, y: 200, angle: 90, w: 50, size: 14 },
  ];
  it.each([0, 90, 270])("can be found where they stand, turned by %i", async (turn) => {
    const files = new Map([["a", await made(["plain"])]]);
    const [w, h] = turn ? [300, 400] : [400, 300];
    const sheet = { ...from("a", 0, { turn }), w, h, words: said };
    const out = await write({ files, sheets: [sheet], title: "" });
    const { said: read } = await readPage(out);
    const unseen = read.filter((r) => r.hidden);
    expect(unseen.map((r) => r.text)).toEqual(said.map((s) => s.text));
    unseen.forEach((r, i) => {
      for (const key of ["x", "y", "w", "size"] as const)
        expect(r[key]).toBeCloseTo(said[i]![key], 1);
      expect(r.angle).toBeCloseTo(said[i]!.angle, 1);
    });
  });
});

describe("forms", () => {
  const form = () =>
    made(["form"], (page) => {
      const f = page.doc.getForm();
      f.createTextField("name").addToPage(page, { x: 10, y: 10, width: 200, height: 20 });
      f.createCheckBox("yes").addToPage(page, { x: 10, y: 40, width: 20, height: 20 });
      const size = f.createRadioGroup("size");
      size.addOptionToPage("S", page, { x: 10, y: 70, width: 20, height: 20 });
      size.addOptionToPage("L", page, { x: 40, y: 70, width: 20, height: 20 });
    });
  const values = { a: { name: "Asha", yes: "Yes", size: "L", missing: "?" } };

  it("fills in fields that stay fields", async () => {
    const files = new Map([["a", await form()]]);
    const out = await write({ files, sheets: [from("a", 0)], values, title: "" });
    const f = (await PDFDocument.load(out)).getForm();
    expect(f.getTextField("name").getText()).toBe("Asha");
    expect(f.getCheckBox("yes").isChecked()).toBe(true);
    expect(f.getRadioGroup("size").getSelected()).toBe("L");
  });

  it("knows a choice by what it stands for, and draws what it says", async () => {
    const list = await made(["form"], (page) => {
      const f = page.doc.getForm().createDropdown("town");
      f.addToPage(page, { x: 10, y: 10, width: 200, height: 20 });
      const [a, b, c, d] = ["pnq", "Pune", "nsk", "Nashik"].map((t) => PDFString.of(t));
      f.acroField.setOptions([
        { value: a!, display: b! },
        { value: c!, display: d! },
      ]);
    });
    const files = new Map([["a", list]]);
    const said = { a: { town: "nsk" } };
    const out = await write({ files, sheets: [from("a", 0)], values: said, title: "" });
    const field = (await PDFDocument.load(out)).getForm().getDropdown("town");
    expect(field.acroField.getValues().map((v) => v.decodeText())).toEqual(["nsk"]);
    const fixed = await write({
      files,
      sheets: [from("a", 0)],
      values: said,
      fixed: true,
      title: "",
    });
    expect((await words(fixed))[0]).toContain("Nashik");
  });

  it("makes them a part of the page, always for an added file", async () => {
    const files = new Map([
      ["a", await form()],
      ["b", await made(["x", "y"])],
    ]);
    const fixed = await write({ files, sheets: [from("a", 0)], values, fixed: true, title: "" });
    const added = await write({
      files,
      sheets: [from("b", 0), from("b", 1), from("a", 0)],
      values,
      title: "",
    });
    expect((await words(fixed))[0]).toContain("Asha");
    expect((await words(added))[2]).toContain("Asha");
    expect((await PDFDocument.load(fixed)).getForm().getFields()).toHaveLength(0);
  });

  it("drops an empty place for a signature with the rest of the form", async () => {
    const signing = await made(["sign"], (page) => {
      const { context } = page.doc;
      const form = page.doc.getForm();
      const place = context.obj({
        Subtype: "Widget",
        FT: "Sig",
        T: PDFString.of("s"),
        Rect: [1, 1, 9, 9],
      });
      const ref = context.register(place);
      page.node.addAnnot(ref);
      form.acroForm.addField(ref);
    });
    const files = new Map([["a", signing]]);
    const out = await write({ files, sheets: [from("a", 0)], fixed: true, title: "" });
    expect((await PDFDocument.load(out)).getForm().getFields()).toHaveLength(0);
  });

  it("keeps letters the font of the form lacks", async () => {
    const files = new Map([["a", await form()]]);
    const said = { a: { name: "आशा" } };
    const out = await write({ files, sheets: [from("a", 0)], values: said, title: "" });
    expect((await PDFDocument.load(out)).getForm().getTextField("name").getText()).toBe("आशा");
  });
});

describe("protection", () => {
  it("saves with a password, and opens only with it", async () => {
    const files = new Map([["a", await made(["private"])]]);
    const out = await write({ files, sheets: [from("a", 0)], title: "", password: "pw" });
    await expect(unlock(out)).rejects.toThrow(Locked);
    await expect(unlock(out, "no")).rejects.toThrow(Locked);
    expect(await words(await unlock(out, "pw"))).toEqual(["private"]);
  });

  it("opens a file that is only protected against changes", async () => {
    const doc = await PDFDocument.create();
    doc.addPage().drawText("read me");
    doc.encrypt({ ownerPassword: "owner", userPassword: "" });
    const free = await unlock(await doc.save());
    expect((await PDFDocument.load(free)).isEncrypted).toBe(false);
    expect(await words(free)).toEqual(["read me"]);
  });

  it("hands back an open file untouched", async () => {
    const a = await made(["open"]);
    expect(await unlock(a)).toBe(a);
  });
});

it("comments are ones other readers know, where they were put", async () => {
  const file = await made(["one", "two"], (page, n) => n && page.setRotation(degrees(90)));
  const comments = [{ text: "Check the sum “½”", x: 30, y: 50, color: [1, 0.9, 0.3] }];
  const out = await write({
    files: new Map([["a", file]]),
    sheets: [
      { ...from("a", 0), comments },
      { ...from("a", 1), w: 300, h: 400, comments },
    ],
    title: "t",
  });
  const doc = await openPdf(out);
  for (const n of [1, 2]) {
    const page = await doc.getPage(n);
    const [note] = await page.getAnnotations();
    expect(note).toMatchObject({ subtype: "Text", contentsObj: { str: "Check the sum “½”" } });
    const [x1, y1, x2, y2] = note!.rect as [number, number, number, number];
    const view = page.getViewport({ scale: 1 });
    const corners = [view.convertToViewportPoint(x1, y1), view.convertToViewportPoint(x2, y2)];
    expect([0, 1].map((i) => Math.min(...corners.map((c) => c[i]!)))).toEqual([30, 50]);
  }
});

describe("light files", () => {
  it("reads px packed the way a png has them, and leaves small pictures alone", async () => {
    const side = 160;
    const row = (y: number) => [y ? 2 : 0, ...Array.from({ length: side }, () => (y ? 1 : 10))];
    const px = new Uint8Array(Array.from({ length: side }, (_, y) => row(y)).flat());
    const shots: { w: number; rgb?: Uint8Array }[] = [];
    const file = await made(["A"], undefined, (doc) => {
      const { context } = doc;
      const look = { Type: "XObject", Subtype: "Image", BitsPerComponent: 8 };
      const add = (name: string, w: number, data: Uint8Array, more: object) => {
        const s = context.flateStream(data, {
          ...look,
          Width: w,
          Height: w,
          ColorSpace: "DeviceGray",
          ...more,
        });
        doc.getPage(0).node.setXObject(PDFName.of(name), context.register(s));
      };
      add("Large", side, px, { DecodeParms: { Predictor: 15, Columns: side } });
      add("Small", 20, new Uint8Array(400), {});
    });
    const job = { files: new Map([["f", file]]), sheets: [from("f", 0)], title: "T" };
    const out = await write(job, async (shot) => {
      shots.push(shot);
      return { bytes: new Uint8Array([1]), w: 80, h: 80 };
    });
    expect(shots).toHaveLength(1);
    expect([...shots[0]!.rgb!.subarray(0, 3)]).toEqual([10, 10, 10]);
    expect(shots[0]!.rgb!.at(-1)).toBe(10 + side - 1);
    expect(await insides(out)).toMatch(/Width 80[\s\S]*DCTDecode|DCTDecode[\s\S]*Width 80/);
  });
});
