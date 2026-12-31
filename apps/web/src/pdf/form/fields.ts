import type { Value, Values } from "@arture/pdf/write";
import type { PageViewport } from "pdfjs-dist";
import type * as Y from "yjs";
import type { Reader } from "../reader";
import type { Source } from "../sheets";

export type Box = { x: number; y: number; w: number; h: number };
type Place = { id: string; name: string; label: string; box: Box; size: number; must: boolean };
// one place on a page where something is filled in
export type Field = Place &
  (
    | { kind: "text"; value: string; lines: boolean; secret: boolean; longest?: number }
    | { kind: "check" | "radio"; value: string; on: string }
    | { kind: "list"; value: readonly string[]; many: boolean; options: Option[] }
    | { kind: "sign" }
  );
type Option = { value: string; label: string };

// what pdf.js says of a field, as far as it is used here
type Raw = {
  id: string;
  subtype: string;
  rect: number[];
  fieldName: string;
  fieldType: "Tx" | "Btn" | "Ch" | "Sig" | null;
  fieldValue: string | string[] | null;
  alternativeText?: string;
  hidden?: boolean;
  readOnly?: boolean;
  required?: boolean;
  password?: boolean;
  multiLine?: boolean;
  maxLen?: number;
  checkBox?: boolean;
  radioButton?: boolean;
  exportValue?: string;
  buttonValue?: string;
  options?: { exportValue: string; displayValue: string }[];
  multiSelect?: boolean;
  defaultAppearanceData?: { fontSize: number };
};

const LARGEST = 12;

export function boxOf(rect: number[], view: PageViewport): Box {
  const [x1, y1, x2, y2] = rect as [number, number, number, number];
  const [a, b] = view.convertToViewportPoint(x1, y1) as [number, number];
  const [c, d] = view.convertToViewportPoint(x2, y2) as [number, number];
  return { x: Math.min(a, c), y: Math.min(b, d), w: Math.abs(c - a), h: Math.abs(d - b) };
}

function fieldOf(raw: Raw, view: PageViewport): Field | null {
  if (raw.subtype !== "Widget" || raw.hidden || raw.readOnly || !raw.fieldName) return null;
  const box = boxOf(raw.rect, view);
  const place = {
    id: raw.id,
    name: raw.fieldName,
    label: raw.alternativeText || raw.fieldName,
    box,
    size: raw.defaultAppearanceData?.fontSize || Math.min(LARGEST, box.h * 0.65),
    must: !!raw.required,
  };
  const value = [raw.fieldValue ?? []].flat();
  if (raw.fieldType === "Sig") return { ...place, kind: "sign" };
  if (raw.fieldType === "Tx")
    return {
      ...place,
      kind: "text",
      value: value[0] ?? "",
      lines: !!raw.multiLine,
      secret: !!raw.password,
      ...(raw.maxLen && { longest: raw.maxLen }),
    };
  if (raw.fieldType === "Ch") {
    const options = (raw.options ?? []).map((o) => ({
      value: o.exportValue,
      label: o.displayValue,
    }));
    return { ...place, kind: "list", value, many: !!raw.multiSelect, options };
  }
  const on = raw.checkBox ? raw.exportValue : raw.radioButton ? raw.buttonValue : undefined;
  if (!on) return null;
  const now = value[0] === "Off" ? "" : (value[0] ?? "");
  if (raw.checkBox) return { ...place, kind: "check", value: now, on };
  // the places of a group often have one description between them
  return { ...place, label: `${place.label}: ${on}`, kind: "radio", value: now, on };
}

// the forms of the files, and what was filled in. that is a part of the document, by the file and
// the name of the field, so all pages that show a field agree
export class Forms {
  private read = new Map<string, Promise<Field[]>>();

  constructor(
    private reader: Reader,
    readonly values: Y.Map<Value>,
  ) {}

  on(source: Source) {
    const key = `${source.file}/${source.page}/${source.turn}`;
    const known = this.read.get(key);
    if (known) return known;
    const read = this.look(source);
    read.catch(() => this.read.delete(key));
    this.read.set(key, read);
    return read;
  }
  private async look({ file, page: n, turn }: Source) {
    const page = await this.reader.page(file, n);
    const view = page.getViewport({ scale: 1, rotation: (page.rotate + turn) % 360 });
    const all = (await page.getAnnotations()) as Raw[];
    return all.flatMap((raw) => fieldOf(raw, view) ?? []);
  }

  valueOf<F extends Exclude<Field, { kind: "sign" }>>(file: string, field: F) {
    return (this.values.get(`${file}/${field.name}`) ?? field.value) as F["value"];
  }
  // for saving
  of(file: string): Values {
    const mine = [...this.values].filter(([key]) => key.startsWith(`${file}/`));
    return Object.fromEntries(mine.map(([key, v]) => [key.slice(file.length + 1), v]));
  }
}
