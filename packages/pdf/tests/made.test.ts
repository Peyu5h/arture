import { PDFDocument } from "@cantoo/pdf-lib";
import { expect, it } from "vitest";
import { type Block, made } from "../src/writer";

const open = async (blocks: Block[]) => PDFDocument.load(await made({ title: "Form", blocks }));
const names = (doc: PDFDocument) =>
  doc
    .getForm()
    .getFields()
    .map((f) => f.getName());

it("makes a file whose fields can be filled in", async () => {
  const doc = await open([
    { title: "Form", under: "For you" },
    { ask: ["Name", { label: "Food", options: ["All", "Vegan"] }] },
    { tick: ["I agree."] },
    { one: "Welcome", of: ["1", "2"] },
    { table: ["What", "Fine"], rows: [["Hall", "[]"]] },
  ]);
  expect(doc.getTitle()).toBe("Form");
  const form = doc.getForm();
  form.getTextField("Name").setText("Ines");
  form.getDropdown("Food").select("Vegan");
  form.getRadioGroup("Welcome").select("2");
  form.getCheckBox("Hall Fine").check();
  // a full stop would make it a field inside another
  form.getCheckBox("I agree").check();
});

it("gives every field a name of its own", async () => {
  const all = names(await open([{ ask: ["Name", "Name"] }, { ask: ["Name", "Name 2"] }]));
  expect(all).toHaveLength(4);
  expect(new Set(all).size).toBe(4);
});

it("begins another page when one is full, with the heads of a table again", async () => {
  const doc = await open([{ table: ["Day", "Sum"], rows: 60 }, "page", { ruled: "dots" }]);
  expect(doc.getPageCount()).toBe(3);
  expect(names(doc)).toHaveLength(120);
});
