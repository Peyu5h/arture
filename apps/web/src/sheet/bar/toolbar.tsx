import { merge, type Style, unmerge } from "@arture/sheet";
import { cn, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator, Tooltip } from "@arture/ui";
import {
  ALargeSmall,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Baseline,
  Bold,
  Italic,
  type LucideIcon,
  PaintBucket,
  Strikethrough,
  TableCellsMerge,
  Underline,
  WrapText,
} from "lucide-react";
import { look, toggle } from "../actions";
import type { Session } from "../session";
import { useSteps } from "../use-session";
import { SIZE } from "../view/text";
import { Borders } from "./borders";
import { Colors } from "./colors";
import { Charting, Drop, Freeze, Order, SumUp, TableLooks } from "./data";
import { Formats } from "./formats";
import { icon, on, tool } from "./icons";

const SIZES = [10, 11, 13, 16, 20, 24, 32];
const FLAGS: ["bold" | "italic" | "underline" | "strike", string, string, LucideIcon][] = [
  ["bold", "Bold", "Mod B", Bold],
  ["italic", "Italic", "Mod I", Italic],
  ["underline", "Underline", "Mod U", Underline],
  ["strike", "Strike through", "Mod 5", Strikethrough],
];
const SIDES = { left: AlignLeft, center: AlignCenter, right: AlignRight };

const Line = () => <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-border" />;

export function Toolbar({ s }: { s: Session }) {
  useSteps(s);
  const { at } = s.sel;
  const style = s.sheet.style(at.r, at.c);
  const press = (
    label: string,
    keys: string | undefined,
    lit: boolean,
    Icon: LucideIcon,
    run: () => void,
  ) => (
    <Tooltip key={label} label={label} keys={keys}>
      <button
        type="button"
        aria-label={label}
        aria-pressed={lit}
        onClick={run}
        className={cn(tool, lit && on)}
      >
        <Icon {...icon} />
      </button>
    </Tooltip>
  );
  const merged = !!s.sheet.mergeAt(at.r, at.c);
  const one = !merged && s.area.r0 === s.area.r1 && s.area.c0 === s.area.c1;
  return (
    <div
      role="toolbar"
      aria-label="Format"
      // pressing one leaves the keys in the grid
      onMouseDown={(e) => e.preventDefault()}
      className="flex h-10 shrink-0 items-center gap-0.5 overflow-x-auto border-border border-b bg-surface px-2 [scrollbar-width:none]"
    >
      <Formats s={s} />
      <Line />
      <Sizes s={s} size={style.size ?? SIZE} />
      {FLAGS.map(([key, label, keys, Icon]) =>
        press(label, keys, !!style[key], Icon, () => toggle(s, key)),
      )}
      <Colors
        s={s}
        label="Colour of the words"
        none="Automatic"
        value={style.color}
        onPick={(color) => look(s, { color })}
      >
        <Baseline {...icon} size={14} />
      </Colors>
      <Colors
        s={s}
        label="Fill"
        none="No fill"
        value={style.fill}
        onPick={(fill) => look(s, { fill })}
      >
        <PaintBucket {...icon} size={14} />
      </Colors>
      <Borders s={s} />
      <Line />
      <Align s={s} style={style} />
      {press("Wrap words", undefined, !!style.wrap, WrapText, () => toggle(s, "wrap"))}
      <Tooltip label={merged ? "Split cells" : "Merge cells"}>
        <button
          type="button"
          aria-label={merged ? "Split cells" : "Merge cells"}
          aria-pressed={merged}
          disabled={one}
          onClick={() => {
            if (merged) return unmerge(s.book, s.sheet, s.area);
            const b = s.area;
            merge(s.book, s.sheet, b);
            s.select([b], { r: b.r0, c: b.c0 });
          }}
          className={cn(tool, merged && on)}
        >
          <TableCellsMerge {...icon} />
        </button>
      </Tooltip>
      <Line />
      <TableLooks s={s} />
      <Order s={s} />
      <Freeze s={s} />
      <Charting s={s} />
      <SumUp s={s} />
    </div>
  );
}

function Sizes({ s, size }: { s: Session; size: number }) {
  return (
    <Drop s={s} label="Size of the words" Icon={ALargeSmall} className="w-28">
      <MenuRadioGroup
        value={String(size)}
        onValueChange={(v) => look(s, { size: Number(v) === SIZE ? null : Number(v) })}
      >
        {SIZES.map((n) => (
          <MenuRadioItem key={n} value={String(n)}>
            {n}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    </Drop>
  );
}

function Align({ s, style }: { s: Session; style: Style }) {
  return (
    <Drop s={s} label="Align" Icon={SIDES[style.align ?? "left"]} className="w-40">
      <MenuRadioGroup
        value={style.align ?? ""}
        onValueChange={(v) => look(s, { align: v as "left" })}
      >
        <MenuRadioItem value="left">Left</MenuRadioItem>
        <MenuRadioItem value="center">Centre</MenuRadioItem>
        <MenuRadioItem value="right">Right</MenuRadioItem>
      </MenuRadioGroup>
      <MenuSeparator />
      <MenuRadioGroup
        value={style.valign ?? "bottom"}
        onValueChange={(v) => look(s, { valign: v as "top" })}
      >
        <MenuRadioItem value="top">Top</MenuRadioItem>
        <MenuRadioItem value="middle">Middle</MenuRadioItem>
        <MenuRadioItem value="bottom">Bottom</MenuRadioItem>
      </MenuRadioGroup>
      <MenuSeparator />
      <MenuItem onSelect={() => look(s, { align: null, valign: null })}>As usual</MenuItem>
    </Drop>
  );
}
