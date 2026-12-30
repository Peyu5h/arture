"use client";

import { replaceText } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { NumberField, SegmentedControl } from "@arture/ui";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  type LucideIcon,
  Underline,
} from "lucide-react";
import { FontPicker } from "../font-picker";
import type { Edit } from "../look-props";
import { ColorRow } from "../panel-parts";
import { Slider } from "../slider";
import type { Viewport } from "../viewport";
import { curved, fitText, oneLine } from "./fit";
import { useTextStyle } from "./use-text-style";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;
const ALIGN = [
  { value: "left", label: "Align left", Icon: AlignLeft },
  { value: "center", label: "Align centre", Icon: AlignCenter },
  { value: "right", label: "Align right", Icon: AlignRight },
  { value: "justify", label: "Justify", Icon: AlignJustify },
] as const;

type Props = { n: NodeOf<"text">; vp: Viewport; edit: Edit };

export function TextProps({ n, vp, edit }: Props) {
  const { cur, style, show } = useTextStyle(vp, n);
  const bold = cur.weight >= 600;
  // letter spacing as a share of the size, so it keeps its look when the size changes
  const spaced = (v: number) => (r: { size: number }) => ({
    spacing: Math.round(v * r.size) / 100,
  });
  const lines = (v: number) => ({ lineHeight: v / 100, ...fitText({ ...n, lineHeight: v / 100 }) });
  return (
    <>
      <div className="flex items-center justify-between gap-1 [&>button]:w-auto! [&>button]:min-w-0 [&>button]:flex-1 [&>button]:shrink">
        <FontPicker
          value={cur.font}
          onPick={(f) => style("Font", () => ({ font: f.family, weight: f.weight }))}
        />
        <NumberField
          label="Size"
          glyph={<span className="text-2xs">Aa</span>}
          className="w-18 shrink-0"
          value={cur.size}
          min={4}
          max={2000}
          onCommit={(size) => style("Text size", () => ({ size }))}
        />
      </div>
      <div className="flex items-center justify-between gap-1">
        <SegmentedControl
          label="Text alignment"
          value={n.align}
          items={ALIGN.map(({ Icon, ...a }) => ({ ...a, icon: <Icon {...ic} /> }))}
          onChange={(align) => edit.set("Align text", { align })}
        />
        <div className="flex">
          <Toggle
            label="Bold"
            Icon={Bold}
            on={bold}
            onClick={() => style("Bold", () => ({ weight: bold ? 400 : 700 }))}
          />
          <Toggle
            label="Italic"
            Icon={Italic}
            on={!!cur.italic}
            onClick={() => style("Italic", () => ({ italic: !cur.italic }))}
          />
          <Toggle
            label="Underline"
            Icon={Underline}
            on={!!cur.underline}
            onClick={() => style("Underline", () => ({ underline: !cur.underline }))}
          />
        </div>
      </div>
      <ColorRow
        label="Colour"
        value={cur.color}
        onMove={(color) => show(() => ({ color }))}
        onCommit={(color) => style("Text colour", () => ({ color }))}
      />
      <Slider
        label="Line height"
        min={70}
        max={250}
        step={5}
        value={Math.round(n.lineHeight * 100)}
        onMove={(v) => edit.show(lines(v))}
        onChange={(v) => edit.set("Line height", lines(v))}
      />
      <Slider
        label="Letter space"
        min={-10}
        max={50}
        value={Math.round(((cur.spacing ?? 0) / cur.size) * 100)}
        onMove={(v) => show(spaced(v))}
        onChange={(v) => style("Letter spacing", spaced(v))}
      />
    </>
  );
}

function Toggle(p: { label: string; Icon: LucideIcon; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={p.label}
      aria-pressed={p.on}
      // the words being typed keep the caret
      onMouseDown={(e) => e.preventDefault()}
      onClick={p.onClick}
      className="grid size-7 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active aria-pressed:bg-surface-active aria-pressed:text-fg"
    >
      <p.Icon {...ic} />
    </button>
  );
}

// the words themselves, and one line of them bent
export function Words({ n, vp, edit }: Props) {
  return (
    <>
      <textarea
        aria-label="Text content"
        defaultValue={n.runs.map((r) => r.text).join("")}
        key={n.id + n.runs.map((r) => r.text).join("")}
        onBlur={(e) => {
          const runs = replaceText(n.runs, e.target.value);
          vp.apply("Edit text", [{ op: "update", id: n.id, props: { runs, ...fitText(n, runs) } }]);
        }}
        className="min-h-16 w-full resize-y rounded-sm border border-border-strong bg-surface px-2 py-1.5 text-xs outline-none hover:border-border-control focus:border-ring"
      />
      {oneLine(n) && (
        <Slider
          label="Curve"
          min={-360}
          max={360}
          step={5}
          value={n.curve ?? 0}
          onMove={(v) => edit.show(curved(n, v))}
          onChange={(v) => edit.set("Curve", curved(n, v))}
        />
      )}
    </>
  );
}
