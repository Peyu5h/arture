import {
  colName,
  isDate,
  type Per,
  rectName,
  type SummarySpec,
  summarize,
  TALLIES,
  type Tally,
} from "@arture/sheet";
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  toast,
} from "@arture/ui";
import { useState } from "react";
import { widen } from "../fit";
import type { Session } from "../session";
import { useSteps } from "../use-session";
import { Of } from "./parts";

const NONE = "none";
const PER = { day: "Each date", month: "By month", year: "By year" };

// adds a table up by what is in its columns
export function SummaryPanel({ s }: { s: Session }) {
  useSteps(s);
  const { sheet } = s;
  const from = sheet.trimmed(s.block(s.area));
  const [picked, setPicked] = useState<Partial<Record<"rows" | "cols" | "value", string>>>({});
  const [how, setHow] = useState<Tally>("sum");
  const [per, setPer] = useState<Per | "day">("month");
  if (!from || from.r1 === from.r0)
    return (
      <p className="p-3 text-fg-subtle text-xs leading-relaxed">
        Choose a cell of a table with names on top, and add it up by any of its columns here.
      </p>
    );
  const cols = Array.from({ length: from.c1 - from.c0 + 1 }, (_, i) => from.c0 + i);
  const names = Object.fromEntries(cols.map((c) => [c, sheet.text(from.r0, c) || colName(c)]));
  const first = (c: number) => sheet.value(from.r0 + 1, c);
  const dated = (c?: number) =>
    c !== undefined && isDate(sheet.style(from.r0 + 1, c).format) && typeof first(c) === "number";
  // what was picked for another table means nothing here
  const own = (k: keyof typeof picked) => {
    const at = picked[k];
    return at && at in names ? Number(at) : undefined;
  };
  const rows = own("rows") ?? cols.find((c) => typeof first(c) === "string") ?? from.c0;
  const across = own("cols");
  const value = own("value") ?? cols.find((c) => typeof first(c) === "number" && !dated(c));
  const spec: SummarySpec = {
    rows,
    cols: across,
    how,
    value,
    ...(per !== "day" && { per }),
  };
  const pick = (k: keyof typeof picked) => (v: string) => setPicked({ ...picked, [k]: v });
  return (
    <div className="space-y-3 p-3">
      <Of at={rectName(from)} />
      <Pick label="A row for each" value={String(rows)} options={names} onPick={pick("rows")} />
      <Pick
        label="A column for each"
        value={across === undefined ? NONE : String(across)}
        options={{ [NONE]: "Nothing", ...names }}
        onPick={pick("cols")}
      />
      {(dated(rows) || dated(across)) && (
        <Pick label="Dates" value={per} options={PER} onPick={(v) => setPer(v as Per)} />
      )}
      <Pick label="Show" value={how} options={TALLIES} onPick={(v) => setHow(v as Tally)} />
      {how !== "count" && (
        <Pick label="Of" value={String(value ?? "")} options={names} onPick={pick("value")} />
      )}
      <Button
        variant="primary"
        className="w-full"
        onClick={() => {
          const as = `summary ${crypto.randomUUID()}`;
          const done = summarize(s.book, sheet, from, spec, as);
          if (!done.ok) return toast("Could not add it up", { description: `${done.error}.` });
          setPicked({});
          s.open(done.sheet);
          // columns are as wide as what their formulas come to
          const all = Array.from({ length: done.area.c1 + 1 }, (_, c) => c);
          void s.calc.idle().then(() => widen(s, s.book.sheet(done.sheet)!, all, as));
        }}
      >
        Make the table
      </Button>
      <p className="text-fg-subtle text-xs leading-relaxed">
        It gets a sheet of its own, and follows when the numbers here change.
      </p>
    </div>
  );
}

function Pick({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: string;
  options: Record<string, string>;
  onPick: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <p className="text-fg-muted text-xs">{label}</p>
      <Select value={value} onValueChange={onPick}>
        <SelectTrigger aria-label={label}>
          <SelectValue placeholder="Choose a column" />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(options).map(([k, name]) => (
            <SelectItem key={k} value={k}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
