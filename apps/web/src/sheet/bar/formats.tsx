import { FORMATS, isDate, isPercent, written } from "@arture/sheet";
import {
  Menu,
  MenuContent,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  Tooltip,
} from "@arture/ui";
import { ChevronDown } from "lucide-react";
import { format, places } from "../actions";
import type { Session } from "../session";
import { opener, tool } from "./icons";

const KINDS: [string, string, number][] = [
  ["Number", FORMATS.number, 1234.5],
  ["Whole number", FORMATS.whole, 1235],
  ["Percent", FORMATS.percent, 0.25],
  ["Scientific", FORMATS.scientific, 1234.5],
];
const MONEY: [string, string][] = [
  ["Dollar", '"$"#,##0.00'],
  ["Euro", '#,##0.00 "€"'],
  ["Pound", '"£"#,##0.00'],
  ["Yen", '"¥"#,##0'],
];
const DAYS: [string, string][] = [
  ["Date", FORMATS.date],
  ["Date in words", "d mmm yyyy"],
  ["Day and month", "ddd, d mmm"],
  ["Time", FORMATS.time],
  ["Date and time", FORMATS.datetime],
];
const DAY = 45_366.6;

// what a chosen format is called on the button
function called(code: string | undefined): string {
  if (!code) return "Automatic";
  if (code === FORMATS.text) return "Text";
  if (isPercent(code)) return "Percent";
  if (isDate(code)) return code === FORMATS.time ? "Time" : "Date";
  if (/[$€£¥]/.test(code)) return "Currency";
  if (/E\+/.test(code)) return "Scientific";
  return "Number";
}

function Item({ label, code, sample }: { label: string; code: string; sample: string }) {
  return (
    <MenuRadioItem value={code}>
      <span className="flex-1">{label}</span>
      <span className="text-fg-subtle text-xs tabular-nums">{sample}</span>
    </MenuRadioItem>
  );
}

export function Formats({ s }: { s: Session }) {
  const { at } = s.sel;
  const code = s.sheet.style(at.r, at.c).format;
  return (
    <>
      <Menu modal={false}>
        <Tooltip label="Format of numbers">
          <MenuTrigger
            aria-label={`Format: ${called(code)}`}
            className={`${opener} w-24 justify-between`}
          >
            <span className="truncate">{called(code)}</span>
            <ChevronDown size={12} strokeWidth={1.5} aria-hidden />
          </MenuTrigger>
        </Tooltip>
        <MenuContent className="w-60" onCloseAutoFocus={(e) => back(e, s)}>
          <MenuRadioGroup value={code ?? ""} onValueChange={(v) => format(s, v || null)}>
            <Item label="Automatic" code="" sample="1234.5" />
            <Item label="Text" code={FORMATS.text} sample="1234.5" />
            <MenuSeparator />
            {KINDS.map(([label, c, n]) => (
              <Item key={c} label={label} code={c} sample={written(n, c).text} />
            ))}
            <MenuSeparator />
            <MenuLabel>Currency</MenuLabel>
            {MONEY.map(([label, c]) => (
              <Item key={c} label={label} code={c} sample={written(1234.5, c).text} />
            ))}
            <MenuSeparator />
            {DAYS.map(([label, c]) => (
              <Item key={c} label={label} code={c} sample={written(DAY, c).text} />
            ))}
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
      <Tooltip label="Fewer decimals">
        <button
          type="button"
          aria-label="Fewer decimals"
          className={tool}
          onClick={() => places(s, -1)}
        >
          <Decimals more={false} />
        </button>
      </Tooltip>
      <Tooltip label="More decimals">
        <button
          type="button"
          aria-label="More decimals"
          className={tool}
          onClick={() => places(s, 1)}
        >
          <Decimals more />
        </button>
      </Tooltip>
    </>
  );
}
// the keys go on working in the grid once a menu has closed, unless somebody has already begun to
// type somewhere else while it was fading
export const back = (e: Event, s: Session) => {
  e.preventDefault();
  const el = document.activeElement;
  const elsewhere = el?.matches("input, textarea") && !(e.target as Node).contains(el);
  if (!elsewhere) s.focus();
};

// a point and one nought or two, drawn because the names of buttons must hold their words
function Decimals({ more }: { more: boolean }) {
  return (
    <svg
      viewBox="0 0 18 16"
      width={18}
      height={16}
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth={1.1}
    >
      <path d="M1.4 7.4h.01" strokeWidth={1.5} strokeLinecap="round" />
      {(more ? [5.2, 10.4] : [5.2]).map((x) => (
        <ellipse key={x} cx={x} cy={4.8} rx={1.8} ry={2.8} />
      ))}
      <path d={more ? "M9 12.5h7m-2.2-2.2 2.2 2.2-2.2 2.2" : "M16 12.5H9m2.2-2.2L9 12.5l2.2 2.2"} />
    </svg>
  );
}
