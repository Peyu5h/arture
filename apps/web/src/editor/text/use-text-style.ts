import { normalizeRuns } from "@arture/engine";
import type { NodeOf, TextRun } from "@arture/schema";
import { useSyncExternalStore } from "react";
import type { Viewport } from "../viewport";
import { activeText } from "./active";
import { attrsOf, MARK, type RunAttrs } from "./doc";
import { fitText } from "./fit";

type Patch = (r: RunAttrs) => Partial<RunAttrs>;

// styles the selected characters while the text editor is open, the whole layer otherwise
export function useTextStyle(vp: Viewport, n: NodeOf<"text">) {
  useSyncExternalStore(activeText.subscribe, activeText.version, () => 0);
  const live = activeText.get();
  const editor = live && !live.isDestroyed ? live : null;
  const at = editor ? (editor.getAttributes(MARK) as Partial<RunAttrs>) : {};
  const cur: RunAttrs = { ...attrsOf(n.runs[0]!) };
  for (const [k, v] of Object.entries(at))
    if (v !== null && v !== undefined) Object.assign(cur, { [k]: v });

  const patched = (patch: Patch) => {
    const runs = normalizeRuns(n.runs.map((r): TextRun => ({ ...r, ...patch(attrsOf(r)) })));
    return { runs, ...fitText(n, runs) };
  };
  return {
    cur,
    editing: !!editor,
    // shown on the canvas while a slider or a colour moves; words being typed are drawn by the
    // text editor, which waits for the change itself
    show: (patch: Patch) => !editor && vp.setPreview(n.id, patched(patch)),
    style(label: string, patch: Patch) {
      vp.setPreview(n.id, null);
      if (!editor) return void vp.apply(label, [{ op: "update", id: n.id, props: patched(patch) }]);
      const { from, to, empty } = editor.state.selection;
      const p = patch(cur);
      const chain = editor.chain().focus();
      // a bare caret styles the whole text, as in other design tools
      if (empty) chain.selectAll().setMark(MARK, p).setTextSelection({ from, to }).run();
      else chain.setMark(MARK, p).run();
    },
  };
}
export type TextStyle = ReturnType<typeof useTextStyle>;
