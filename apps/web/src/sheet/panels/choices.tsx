import {
  type CheckSpec,
  colored,
  FORMATS,
  inside,
  PALE,
  readInput,
  rectName,
  setCheck,
  written,
} from "@arture/sheet";
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@arture/ui";
import { Plus, X } from "lucide-react";
import type { Session } from "../session";
import { useSteps } from "../use-session";
import { Of, Written } from "./parts";

type List = Extract<CheckSpec, { kind: "list" }>;
const KINDS = {
  any: "Anything",
  tick: "A box to tick",
  list: "One of a list",
  number: "A number",
  date: "A date",
} as const;
type Kind = keyof typeof KINDS;
const MOST = 20;

// a list begins with what already stands in the cells
function begun(s: Session, kind: Kind): CheckSpec | null {
  if (kind === "any") return null;
  if (kind !== "list") return { kind };
  const { sheet } = s;
  const b = sheet.trimmed(s.area);
  const seen = new Set<string>();
  for (let r = b?.r0 ?? 0; b && r <= b.r1 && seen.size <= MOST; r++)
    for (let c = b.c0; c <= b.c1; c++) {
      const text = sheet.text(r, c).trim();
      if (text) seen.add(text);
    }
  const texts = seen.size && seen.size <= MOST ? [...seen] : ["To do", "Doing", "Done"];
  return { kind, options: colored(texts) };
}

// what may stand in the chosen cells
export function ChoicesPanel({ s }: { s: Session }) {
  useSteps(s);
  const { sheet, area, sel } = s;
  // inside of cells that have one already, all of them are meant
  const own = sheet.checks.find((k) => inside(k, sel.at.r, sel.at.c));
  const at = own && inside(own, area.r0, area.c0) && inside(own, area.r1, area.c1) ? own : area;
  const check = own?.check;
  const set = (next: CheckSpec | null) =>
    setCheck(s.book, sheet, { r0: at.r0, r1: at.r1, c0: at.c0, c1: at.c1 }, next);
  return (
    <div className="space-y-3 p-3">
      <div>
        <Of at={rectName(at)} />
        <Select value={check?.kind ?? "any"} onValueChange={(v) => set(begun(s, v as Kind))}>
          <SelectTrigger aria-label="What may stand here">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(KINDS).map(([k, label]) => (
              <SelectItem key={k} value={k}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {check?.kind === "list" && <Options list={check} onChange={set} />}
      {(check?.kind === "number" || check?.kind === "date") && (
        <Limits check={check} onChange={set} />
      )}
      {check && check.kind !== "tick" && (
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={!!check.free}
            onChange={(e) => set({ ...check, free: e.target.checked || undefined })}
            className="accent-fg"
          />
          Allow other values, and mark them
        </label>
      )}
      <p className="text-fg-subtle text-xs leading-relaxed">
        {!check
          ? "A list, a box to tick or limits keep a column tidy."
          : check.kind === "tick"
            ? "Press a box or Space. Ticked is TRUE in formulas."
            : check.kind === "list"
              ? "Press the arrow of a cell, or Alt and the down key."
              : "What does not fit is turned away while typing."}
      </p>
    </div>
  );
}

function Options({ list, onChange }: { list: List; onChange: (c: List) => void }) {
  const { options } = list;
  const put = (i: number, next: Partial<List["options"][number]>) =>
    onChange({ ...list, options: options.map((o, k) => (k === i ? { ...o, ...next } : o)) });
  const next = (color?: string) => PALE[(PALE.indexOf(color ?? "") + 1) % PALE.length]!;
  return (
    <div className="space-y-1">
      <ul aria-label="Choices" className="space-y-1">
        {options.map((o, i) => (
          <li key={`${i.toString()} ${o.text}`} className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label={`Colour of ${o.text}`}
              onClick={() => put(i, { color: next(o.color) })}
              style={{ background: o.color }}
              className="size-5 shrink-0 rounded-xs border border-border-strong focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1"
            />
            <Written
              label={`Choice ${i + 1}`}
              value={o.text}
              onDone={(text) => text.trim() && put(i, { text: text.trim() })}
            />
            <button
              type="button"
              aria-label={`Remove ${o.text}`}
              disabled={options.length < 2}
              onClick={() => onChange({ ...list, options: options.toSpliced(i, 1) })}
              className="grid size-7 shrink-0 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-40"
            >
              <X size={14} strokeWidth={1.5} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <Button
        variant="ghost"
        size="sm"
        onClick={() =>
          onChange({
            ...list,
            options: [
              ...options,
              { text: `Choice ${options.length + 1}`, color: next(options.at(-1)?.color) },
            ],
          })
        }
      >
        <Plus size={14} strokeWidth={1.5} aria-hidden />
        Add a choice
      </Button>
    </div>
  );
}

type Limited = Extract<CheckSpec, { kind: "number" | "date" }>;
function Limits({ check, onChange }: { check: Limited; onChange: (c: Limited) => void }) {
  const date = check.kind === "date";
  const show = (n?: number) =>
    n === undefined ? "" : date ? written(n, FORMATS.date).text : String(n);
  const read = (text: string) => {
    const { value } = readInput(text);
    return typeof value === "number" ? value : undefined;
  };
  const field = (label: string, key: "least" | "most") => (
    <div className="grid grid-cols-[3rem_1fr] items-center gap-2 text-fg-muted text-xs">
      {label}
      <Written
        label={label}
        type={date ? "date" : "number"}
        value={show(check[key])}
        placeholder="Any"
        onDone={(v) => onChange({ ...check, [key]: read(v) })}
      />
    </div>
  );
  return (
    <div className="space-y-1.5">
      {field("From", "least")}
      {field("To", "most")}
      {check.kind === "number" && (
        <label className="flex items-center gap-2 pt-1 text-xs">
          <input
            type="checkbox"
            checked={!!check.whole}
            onChange={(e) => onChange({ ...check, whole: e.target.checked || undefined })}
            className="accent-fg"
          />
          Whole numbers only
        </label>
      )}
    </div>
  );
}
