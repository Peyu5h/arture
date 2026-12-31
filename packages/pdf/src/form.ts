import {
  PDFAcroChoice,
  PDFCheckBox,
  PDFDict,
  type PDFDocument,
  PDFDropdown,
  type PDFForm,
  PDFHexString,
  PDFName,
  PDFOptionList,
  type PDFPage,
  PDFRadioGroup,
  PDFTextField,
  type PDFWidgetAnnotation,
} from "@cantoo/pdf-lib";

// what was filled in, by the name of the field. a box or a round one says which of its places is
// on, by the name the file gives that, or nothing
export type Value = string | readonly string[];
export type Values = Readonly<Record<string, Value>>;

export const hasForm = (doc: PDFDocument) => !!doc.catalog.AcroForm();

type Written = PDFTextField | PDFDropdown | PDFOptionList;

const cut = (field: PDFTextField, value: string) =>
  value.slice(0, field.getMaxLength() ?? value.length);

// writes a value and draws it. false when the font of the form lacks a letter of it: the reader
// then has to draw the field
function put(form: PDFForm, field: Written, value: Value) {
  const { acroField } = field;
  const options = acroField instanceof PDFAcroChoice ? acroField.getOptions() : [];
  const values = [value].flat();
  const said = values.map((v) => {
    const hit = options.find((o) => o.value.decodeText() === v);
    return (hit?.display ?? hit?.value)?.decodeText() ?? v;
  });
  let drawn = true;
  try {
    if (field instanceof PDFTextField) field.setText(cut(field, said.join("\n")));
    else if (said.length) field.select(said);
    else field.clear();
    field.updateAppearances(form.getDefaultFont());
  } catch {
    for (const w of acroField.getWidgets()) w.dict.delete(PDFName.of("AP"));
    drawn = false;
  }
  form.markFieldAsClean(field.ref);
  // a list is drawn with what its choices say, and holds what they stand for
  const held = field instanceof PDFTextField ? [cut(field, said.join("\n"))] : values;
  const all = held.map((v) => PDFHexString.fromText(v));
  const one = all.length === 1 ? all[0]! : acroField.dict.context.obj(all);
  if (all.length) acroField.dict.set(PDFName.of("V"), one);
  return drawn;
}

// several places can share one field, each with a name for being on, which a list of the field may
// say in plain words
function press({ acroField }: PDFCheckBox | PDFRadioGroup, value: string) {
  const off = PDFName.of("Off");
  const said = acroField.getExportValues()?.map((v) => v.decodeText()) ?? [];
  const places = acroField.getWidgets().map((w, i) => {
    const on = w.getOnValue() ?? PDFName.of("Yes");
    return { w, on, names: [on.decodeText(), said[i]] };
  });
  const state = value ? places.find((p) => p.names.includes(value))?.on : off;
  if (!state) return;
  acroField.dict.set(PDFName.of("V"), state);
  for (const { w, on } of places) w.setAppearanceState(on === state ? on : off);
}

// fills in the fields of a file. a form's font may lack some letters; the reader is then asked to
// draw the field itself
export function fill(doc: PDFDocument, values: Values) {
  const form = doc.getForm();
  let strange = false;
  for (const [name, value] of Object.entries(values)) {
    const field = form.getFieldMaybe(name);
    if (field instanceof PDFCheckBox || field instanceof PDFRadioGroup) press(field, String(value));
    else if (
      field instanceof PDFTextField ||
      field instanceof PDFDropdown ||
      field instanceof PDFOptionList
    )
      strange = !put(form, field, value) || strange;
  }
  if (strange) form.acroForm.dict.set(PDFName.of("NeedAppearances"), doc.context.obj(true));
}

// the fields as they are filled in, now a part of the page. one that looks like nothing, such as an
// empty place for a signature, just goes
export function fix(doc: PDFDocument) {
  const form = doc.getForm();
  const drawn = ({ dict }: PDFWidgetAnnotation) =>
    !!dict.lookupMaybe(PDFName.of("AP"), PDFDict)?.has(PDFName.of("N"));
  for (const field of form.getFields())
    if (!field.acroField.getWidgets().every(drawn)) form.removeField(field);
  form.flatten();
}

// the fields on these pages, with what was written in them
export function dropFields(doc: PDFDocument, pages: readonly PDFPage[]) {
  const notes = new Set(
    pages.flatMap(({ node }) => {
      const all = node.Annots();
      return all?.asArray().map((_, i) => all.lookup(i)) ?? [];
    }),
  );
  const form = doc.getForm();
  for (const field of form.getFields())
    if (field.acroField.getWidgets().some((w) => notes.has(w.dict))) form.removeField(field);
}
