import { Input, NumberField, SegmentedControl } from "@arture/ui";
import { AlignCenter, AlignLeft, AlignRight, PanelBottom, PanelTop } from "lucide-react";
import { type ReactNode, useId } from "react";
import { ColorRow } from "@/editor/panel-parts";
import { Slider } from "@/editor/slider";
import type { PdfSession } from "../session";
import { BEGIN, type Every, NUMBERS, type Side } from "./settings";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;
const SIDES = [
  { value: "left", label: "Left", icon: <AlignLeft {...ic} /> },
  { value: "center", label: "Middle", icon: <AlignCenter {...ic} /> },
  { value: "right", label: "Right", icon: <AlignRight {...ic} /> },
] as const;
const ROWS = [
  { value: "top", label: "At the top", icon: <PanelTop {...ic} /> },
  { value: "bottom", label: "At the bottom", icon: <PanelBottom {...ic} /> },
] as const;

// what goes on every page of the file
export function EveryPanel({ s }: { s: PdfSession }) {
  const { watermark, numbers, header, footer } = s.every.settings;
  return (
    <>
      <Kind s={s} of="watermark" title="Watermark">
        {watermark && <Watermark s={s} now={watermark} />}
      </Kind>
      <Kind s={s} of="numbers" title="Page numbers">
        {numbers && <Numbers s={s} now={numbers} />}
      </Kind>
      <Kind s={s} of="header" title="Header">
        {header && <Line s={s} of="header" label="Header text" now={header} />}
      </Kind>
      <Kind s={s} of="footer" title="Footer">
        {footer && <Line s={s} of="footer" label="Footer text" now={footer} />}
      </Kind>
    </>
  );
}

type Part<K extends keyof Every> = NonNullable<Every[K]>;

function Kind(p: { s: PdfSession; of: keyof Every; title: string; children?: ReactNode }) {
  const { s, of, title, children } = p;
  return (
    <section className="border-border border-b px-3 py-2">
      <label className="flex h-7 items-center justify-between font-medium text-xs">
        {title}
        <input
          type="checkbox"
          checked={!!children}
          onChange={(e) => s.setEvery(of, e.target.checked ? BEGIN[of] : null)}
          className="accent-fg"
        />
      </label>
      {children && <div className="space-y-2 pt-1 pb-1">{children}</div>}
    </section>
  );
}

function Watermark({ s, now }: { s: PdfSession; now: Part<"watermark"> }) {
  const set = (part: Partial<typeof now>) => s.setEvery("watermark", { ...now, ...part });
  const show = (part: Partial<typeof now>) => s.tryEvery({ watermark: { ...now, ...part } });
  return (
    <>
      <Words label="Watermark text" value={now.text} onChange={(text) => set({ text })} />
      <ColorRow
        label="Colour"
        value={now.color}
        onMove={(color) => show({ color })}
        onCommit={(color) => set({ color })}
      />
      <Slider
        label="Opacity"
        min={5}
        max={100}
        value={Math.round(now.opacity * 100)}
        onMove={(v) => show({ opacity: v / 100 })}
        onChange={(v) => set({ opacity: v / 100 })}
      />
      <Slider
        label="Size"
        min={10}
        max={100}
        value={Math.round(now.size * 100)}
        onMove={(v) => show({ size: v / 100 })}
        onChange={(v) => set({ size: v / 100 })}
      />
      <Slider
        label="Angle"
        min={-90}
        max={90}
        step={5}
        value={now.angle}
        onMove={(angle) => show({ angle })}
        onChange={(angle) => set({ angle })}
      />
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={now.tiled}
          onChange={(e) => set({ tiled: e.target.checked })}
          className="accent-fg"
        />
        Repeat it over the page
      </label>
    </>
  );
}

function Numbers({ s, now }: { s: PdfSession; now: Part<"numbers"> }) {
  const set = (part: Partial<typeof now>) => s.setEvery("numbers", { ...now, ...part });
  const id = useId();
  return (
    <>
      <div className="flex items-center gap-2">
        <label htmlFor={id} className="text-fg-muted text-xs">
          Written as
        </label>
        <select
          id={id}
          value={now.look}
          onChange={(e) => set({ look: e.target.value as typeof now.look })}
          className="h-7 min-w-0 flex-1 rounded-sm border border-border-strong bg-surface-raised px-1.5 text-xs"
        >
          {NUMBERS.map((look) => (
            <option key={look}>{look}</option>
          ))}
        </select>
      </div>
      <div className="flex justify-between">
        <SegmentedControl
          label="Edge"
          items={ROWS}
          value={now.row}
          onChange={(row) => set({ row })}
        />
        <Sides value={now.side} onChange={(side) => set({ side })} />
      </div>
      <Count label="From page" value={now.from} onChange={(from) => set({ from })} />
      <Count label="First number" value={now.first} onChange={(first) => set({ first })} />
    </>
  );
}

const Count = (p: { label: string; value: number; onChange: (v: number) => void }) => (
  <div className="flex items-center justify-between text-fg-muted text-xs">
    {p.label}
    <NumberField
      label={p.label}
      glyph=" "
      className="w-16 bg-surface-hover"
      min={1}
      max={9999}
      value={p.value}
      onCommit={(v) => p.onChange(Math.round(v))}
    />
  </div>
);

function Line(p: { s: PdfSession; of: "header" | "footer"; label: string; now: Part<"header"> }) {
  const { s, of, label, now } = p;
  return (
    <>
      <Words label={label} value={now.text} onChange={(text) => s.setEvery(of, { ...now, text })} />
      <Sides value={now.side} onChange={(side) => s.setEvery(of, { ...now, side })} />
    </>
  );
}

const Sides = (p: { value: Side; onChange: (side: Side) => void }) => (
  <SegmentedControl label="Side" items={SIDES} value={p.value} onChange={p.onChange} />
);

const Words = (p: { label: string; value: string; onChange: (text: string) => void }) => (
  <Input
    key={p.value}
    defaultValue={p.value}
    aria-label={p.label}
    placeholder={p.label}
    maxLength={200}
    onBlur={(e) => e.target.value !== p.value && p.onChange(e.target.value)}
    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
    className="h-7 text-xs"
  />
);
