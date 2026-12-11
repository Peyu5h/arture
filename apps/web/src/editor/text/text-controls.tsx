"use client";

import { normalizeRuns } from "@arture/engine";
import type { NodeOf, TextRun } from "@arture/schema";
import { cn } from "@arture/ui";
import { Bold, Italic, Minus, Plus, Underline } from "lucide-react";
import { useSyncExternalStore } from "react";
import { FontPicker } from "../font-picker";
import type { Viewport } from "../viewport";
import { activeText } from "./active";
import { attrsOf, MARK, type RunAttrs } from "./doc";
import { fitText } from "./fit";

const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;

// styles the selected characters while the text editor is open, the whole layer otherwise
export function TextControls({ vp, n, btn }: { vp: Viewport; n: NodeOf<"text">; btn: string }) {
  useSyncExternalStore(activeText.subscribe, activeText.version, () => 0);
  const live = activeText.get();
  const editor = live && !live.isDestroyed ? live : null;
  const at = editor ? (editor.getAttributes(MARK) as Partial<RunAttrs>) : {};
  const cur: RunAttrs = { ...attrsOf(n.runs[0]!) };
  for (const [k, v] of Object.entries(at))
    if (v !== null && v !== undefined) Object.assign(cur, { [k]: v });

  const style = (label: string, patch: (r: RunAttrs) => Partial<RunAttrs>) => {
    if (editor) {
      const { from, to, empty } = editor.state.selection;
      const p = patch(cur);
      const chain = editor.chain().focus();
      // a bare caret styles the whole text, as in other design tools
      if (empty) chain.selectAll().setMark(MARK, p).setTextSelection({ from, to }).run();
      else chain.setMark(MARK, p).run();
      return;
    }
    const runs = normalizeRuns(n.runs.map((r): TextRun => ({ ...r, ...patch(attrsOf(r)) })));
    vp.apply(label, [{ op: "update", id: n.id, props: { runs, ...fitText(n, runs) } }]);
  };
  const size = (k: number) =>
    style("Text size", (r) => ({
      size: Math.max(4, Math.round((editor ? cur.size : r.size) * k)),
    }));
  const toggle = (key: "italic" | "underline", label: string) =>
    style(label, () => ({ [key]: !cur[key] }));
  const bold = cur.weight >= 600;
  const flag = (on: boolean) =>
    cn(btn, on && "bg-surface-active text-fg", !editor && "max-sm:hidden");

  return (
    <>
      <label className={cn(btn, "relative")} title="Text colour">
        <span className="size-4 rounded-full ring-1 ring-fg/25" style={{ background: cur.color }} />
        <input
          type="color"
          aria-label="Text colour"
          value={cur.color.slice(0, 7)}
          onChange={(e) => style("Text colour", () => ({ color: e.target.value }))}
          className="absolute inset-0 opacity-0"
        />
      </label>
      <FontPicker
        value={cur.font}
        onPick={(f) => style("Font", () => ({ font: f.family, weight: f.weight }))}
      />
      <button
        type="button"
        aria-label="Smaller text"
        className={btn}
        onClick={() => size(1 / 1.15)}
      >
        <Minus {...ic} />
      </button>
      <span className="w-8 shrink-0 text-center text-xs tabular-nums">{Math.round(cur.size)}</span>
      <button type="button" aria-label="Larger text" className={btn} onClick={() => size(1.15)}>
        <Plus {...ic} />
      </button>
      <span className="mx-0.5 h-5 w-px shrink-0 bg-border" />
      <button
        type="button"
        aria-label="Bold"
        aria-pressed={bold}
        className={flag(bold)}
        onClick={() => style("Bold", () => ({ weight: bold ? 400 : 700 }))}
      >
        <Bold {...ic} />
      </button>
      <button
        type="button"
        aria-label="Italic"
        aria-pressed={cur.italic}
        className={flag(!!cur.italic)}
        onClick={() => toggle("italic", "Italic")}
      >
        <Italic {...ic} />
      </button>
      <button
        type="button"
        aria-label="Underline"
        aria-pressed={cur.underline}
        className={flag(!!cur.underline)}
        onClick={() => toggle("underline", "Underline")}
      >
        <Underline {...ic} />
      </button>
    </>
  );
}
