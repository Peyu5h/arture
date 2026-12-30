import { CHART_TYPES, freeze, meet, setFilter, setTable, TONES } from "@arture/sheet";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuTrigger,
  Tooltip,
  toast,
} from "@arture/ui";
import {
  ArrowDownAZ,
  ArrowDownUp,
  ArrowUpAZ,
  ChartColumn,
  ChevronDown,
  Filter,
  FilterX,
  type LucideIcon,
  Sigma,
  Snowflake,
  Table2,
  Trash2,
} from "lucide-react";
import type { ReactNode } from "react";
import { keyLabel } from "@/editor/key-label";
import { sortBy, sumUp } from "../actions";
import type { Session } from "../session";
import { back } from "./formats";
import { icon, opener, tool } from "./icons";

export function Drop({
  s,
  label,
  Icon,
  children,
  className = "w-52",
}: {
  s: Session;
  label: string;
  Icon: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Menu modal={false}>
      <Tooltip label={label}>
        <MenuTrigger aria-label={label} className={opener}>
          <Icon {...icon} />
          <ChevronDown size={10} strokeWidth={1.5} aria-hidden />
        </MenuTrigger>
      </Tooltip>
      <MenuContent className={className} onCloseAutoFocus={(e) => back(e, s)}>
        {children}
      </MenuContent>
    </Menu>
  );
}

const LOOKS: Record<(typeof TONES)[number], string> = {
  plain: "Grey",
  blue: "Blue",
  green: "Green",
  amber: "Amber",
  red: "Red",
};
const DOTS = {
  plain: "#a3a3a3",
  blue: "#5f8ddb",
  green: "#6ba964",
  amber: "#dd9b3c",
  red: "#e5715c",
};
export const CHARTS: Record<(typeof CHART_TYPES)[number], string> = {
  columns: "Columns",
  bars: "Bars",
  line: "Line",
  area: "Area",
  donut: "Donut",
  scatter: "Scatter",
};

// what is chosen, or everything around one cell
const block = (s: Session) => s.sheet.trimmed(s.block(s.area));
const nothing = () =>
  toast("Nothing to work with", { description: "Choose some filled cells first." });

export function TableLooks({ s }: { s: Session }) {
  const here = s.sheet.tables.some((t) => meet(t, s.area));
  return (
    <Drop s={s} label="Table look" Icon={Table2} className="w-44">
      {TONES.map((t) => (
        <MenuItem
          key={t}
          onSelect={() => {
            const b = block(s);
            if (b) setTable(s.book, s.sheet, b, t);
            else nothing();
          }}
        >
          <span aria-hidden className="size-2.5 rounded-[2px]" style={{ background: DOTS[t] }} />
          {LOOKS[t]}
        </MenuItem>
      ))}
      <MenuSeparator />
      <MenuItem disabled={!here} onSelect={() => setTable(s.book, s.sheet, s.area, null)}>
        <Trash2 aria-hidden /> Remove the look
      </MenuItem>
    </Drop>
  );
}

export function turnFilter(s: Session) {
  if (s.sheet.filter) return setFilter(s.book, s.sheet, null);
  const b = block(s);
  if (b && b.r1 > b.r0) setFilter(s.book, s.sheet, b);
  else nothing();
}
export function Order({ s }: { s: Session }) {
  const on = !!s.sheet.filter;
  return (
    <Drop s={s} label="Sort and filter" Icon={ArrowDownUp} className="w-60">
      <MenuItem onSelect={() => sortBy(s, false)}>
        <ArrowDownAZ aria-hidden /> Sort A to Z
      </MenuItem>
      <MenuItem onSelect={() => sortBy(s, true)}>
        <ArrowUpAZ aria-hidden /> Sort Z to A
      </MenuItem>
      <MenuSeparator />
      <MenuItem shortcut={keyLabel("Mod Shift L")} onSelect={() => turnFilter(s)}>
        {on ? <FilterX aria-hidden /> : <Filter aria-hidden />}
        {on ? "Remove the filter" : "Filter"}
      </MenuItem>
    </Drop>
  );
}

export function Freeze({ s }: { s: Session }) {
  const { r, c } = s.sel.at;
  const { frozen } = s.sheet;
  const put = (rows: number, cols: number) =>
    s.book.edit(() => {
      freeze(s.book, s.sheet, "rows", rows);
      freeze(s.book, s.sheet, "cols", cols);
    });
  return (
    <Drop s={s} label="Freeze" Icon={Snowflake}>
      <MenuLabel>Keep in view</MenuLabel>
      <MenuItem onSelect={() => put(1, 0)}>First row</MenuItem>
      <MenuItem onSelect={() => put(0, 1)}>First column</MenuItem>
      <MenuItem onSelect={() => put(1, 1)}>First row and column</MenuItem>
      <MenuItem disabled={!r && !c} onSelect={() => put(r, c)}>
        Everything above and left of the cell
      </MenuItem>
      <MenuSeparator />
      <MenuItem disabled={!frozen.r && !frozen.c} onSelect={() => put(0, 0)}>
        Nothing
      </MenuItem>
    </Drop>
  );
}

export function Charting({ s }: { s: Session }) {
  return (
    <Drop s={s} label="Chart" Icon={ChartColumn} className="w-36">
      {CHART_TYPES.map((t) => (
        <MenuItem key={t} onSelect={() => (block(s) ? s.addChart(t) : nothing())}>
          {CHARTS[t]}
        </MenuItem>
      ))}
    </Drop>
  );
}

export function SumUp({ s }: { s: Session }) {
  return (
    <Tooltip label="Sum" keys="Alt =">
      <button type="button" aria-label="Sum" className={tool} onClick={() => sumUp(s)}>
        <Sigma {...icon} />
      </button>
    </Tooltip>
  );
}
