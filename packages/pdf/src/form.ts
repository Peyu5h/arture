import {
  PDFCheckBox,
  type PDFDocument,
  PDFDropdown,
  PDFHexString,
  PDFName,
  PDFOptionList,
  type PDFPage,
  PDFRadioGroup,
  PDFTextField,
} from "@cantoo/pdf-lib";

// what was filled in, by the name of the field
export type Values = Readonly<Record<string, string | boolean | string[]>>;

export const hasForm = (doc: PDFDocument) => !!doc.catalog.AcroForm();

function writeText(field: PDFTextField, value: string) {
  const longest = field.getMaxLength();
  field.setText(longest === undefined ? value : value.slice(0, longest));
}

// fills in the fields of a file. a form's font may lack some letters; the reader is then asked to
// draw the field itself
export function fill(doc: PDFDocument, values: Values) {
  const form = doc.getForm();
  let strange = false;
  for (const [name, value] of Object.entries(values)) {
    const field = form.getFieldMaybe(name);
    if (field instanceof PDFTextField && typeof value === "string") {
      writeText(field, value);
      try {
        field.updateAppearances(form.getDefaultFont());
      } catch {
        field.acroField.setValue(PDFHexString.fromText(value));
        for (const w of field.acroField.getWidgets()) w.dict.delete(PDFName.of("AP"));
        form.markFieldAsClean(field.ref);
        strange = true;
      }
    } else if (field instanceof PDFCheckBox) value ? field.check() : field.uncheck();
    else if (field instanceof PDFRadioGroup && typeof value === "string")
      value ? field.select(value) : field.clear();
    else if (field instanceof PDFDropdown || field instanceof PDFOptionList)
      field.select(value as string | string[]);
  }
  if (strange) form.acroForm.dict.set(PDFName.of("NeedAppearances"), doc.context.obj(true));
}

// the fields as they are filled in, now a part of the page
export function fix(doc: PDFDocument) {
  doc.getForm().flatten();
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
