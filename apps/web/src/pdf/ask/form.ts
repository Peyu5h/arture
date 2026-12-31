import type { PdfStep } from "@arture/ai-client/pdf";
import type { Value } from "@arture/pdf/write";
import type { Field } from "../form/fields";
import type { PageNode, PdfSession } from "../session";
import { wrong } from "./where";

type Fill = Extract<PdfStep, { do: "fill" }>;

function valueFor(f: Field, value: Fill["value"]): Value {
  const say = JSON.stringify(f.name);
  if (f.kind === "sign") return wrong(`${say} is for the person to sign`);
  if (f.kind === "text") {
    if (f.secret) return wrong(`${say} is a password, which the person writes`);
    const text = String(value);
    if (f.longest && text.length > f.longest)
      return wrong(`${say} has room for ${f.longest} letters`);
    return text;
  }
  if (f.kind === "list")
    return [value].flat().map((v) => {
      const hit = f.options.find((o) => o.label === v || o.value === v);
      return hit?.value ?? wrong(`${say} is one of ${f.options.map((o) => o.label).join(", ")}`);
    });
  return value === false || value === "" ? "" : f.on;
}

// what to write in which field, by its name or what it is called
export async function filled(s: PdfSession, pages: readonly PageNode[], q: Fill) {
  for (const { source } of pages) {
    const fields = source ? await s.forms.on(source).catch(() => []) : [];
    const mine = fields.filter((f) => f.name === q.field || f.label === q.field);
    // of a group, the place that is meant
    const field = mine.find((f) => f.kind === "radio" && f.on === q.value) ?? mine[0];
    if (field && source)
      return { file: source.file, name: field.name, value: valueFor(field, q.value) };
  }
  return wrong(`there is no field called "${q.field}"`);
}
