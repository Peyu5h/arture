"use client";

import { type Engine, isBent } from "@arture/engine";
import type { NodeOf } from "@arture/schema";
import { Editor } from "@tiptap/core";
import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { UndoRedo } from "@tiptap/extensions";
import { useEffect, useRef } from "react";
import { fallbackCss } from "@/lib/indic-fonts";
import type { Viewport } from "../viewport";
import { activeText } from "./active";
import { docToRuns, plain, runsToDoc } from "./doc";
import { RunStyle } from "./extension";
import { fitText } from "./fit";

const VALIGN = { top: "flex-start", middle: "center", bottom: "flex-end" } as const;

// a dom editor laid exactly over a text layer: same box, fonts, line boxes and zoom.
// edits land in the document at idle and on close as one undo step
export function TextEditor({ vp, engine, id }: { vp: Viewport; engine: Engine; id: string }) {
  const box = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const start = engine.store.get(id);
    if (start?.type !== "text" || !box.current || !mount.current) return;
    const text = () => {
      const n = engine.store.get(id);
      return n?.type === "text" ? n : null;
    };
    engine.history.beginGroup();
    const editor = new Editor({
      element: mount.current,
      extensions: [Document, Paragraph, Text, RunStyle, UndoRedo],
      content: runsToDoc(start.runs),
      editorProps: {
        attributes: { "aria-label": "Edit text", class: "outline-none", spellcheck: "true" },
      },
    });
    // a text range, not the whole document, so typing over it keeps the run style
    const end = editor.state.doc.content.size - 1;
    editor
      .chain()
      .focus()
      .setTextSelection(vp.editAll ? { from: 1, to: end } : end)
      .run();
    activeText.set(editor);

    let timer = 0;
    const commit = () => {
      clearTimeout(timer);
      const n = text();
      if (!n) return;
      const runs = docToRuns(editor.getJSON(), n.runs[0]!);
      if (JSON.stringify(runs) === JSON.stringify(n.runs)) return;
      vp.apply("Edit text", [{ op: "update", id, props: { runs, ...fitText(n, runs) } }]);
    };
    editor.on("update", () => {
      clearTimeout(timer);
      timer = window.setTimeout(commit, 400);
    });

    // escape closes and keeps the layer selected; mod enter closes too
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        vp.editText(null);
      }
    };
    editor.view.dom.addEventListener("keydown", onKey);

    const place = (n: NodeOf<"text">) => {
      const s = vp.screenBox(id);
      const el = box.current;
      if (!s || !el) return;
      const z = s.w / n.w;
      el.style.transform = `translate(${s.x}px, ${s.y}px) scale(${z})`;
      el.style.width = `${n.w}px`;
      const inner = el.firstElementChild as HTMLElement;
      inner.style.transform = n.rotation ? `rotate(${n.rotation}deg)` : "";
      inner.style.transformOrigin = `${n.w / 2}px ${n.h / 2}px`;
      // a bent line is written straight, over the middle of its box
      const bent = isBent(n);
      Object.assign(mount.current!.style, {
        width: bent ? "max-content" : "",
        alignSelf: bent ? "center" : "",
      });
      inner.style.minHeight = `${n.h}px`;
      inner.style.height = n.autoSize === "fixed" ? `${n.h}px` : "";
      inner.style.justifyContent = VALIGN[bent ? "middle" : n.valign];
      inner.style.textAlign = n.align;
      inner.style.lineHeight = String(n.lineHeight);
      inner.style.opacity = String(n.opacity);
      // unmarked text (pasted) shows in the layer's base style, as it will be saved
      const r = n.runs[0]!;
      Object.assign(inner.style, {
        fontFamily: fallbackCss(r.font),
        fontWeight: String(r.weight),
        fontSize: `${r.size}px`,
        color: r.color,
      });
    };
    const off = vp.onPaint(() => {
      const n = text();
      if (n) place(n);
    });

    return () => {
      commit();
      off();
      editor.view.dom.removeEventListener("keydown", onKey);
      activeText.set(null);
      editor.destroy();
      // a layer left with no text goes away, as in other design tools
      const n = text();
      if (n && !plain(n.runs).trim()) {
        vp.apply("Delete empty text", [{ op: "delete", id }]);
        engine.select([]);
      }
      engine.history.endGroup();
    };
  }, [vp, engine, id]);

  return (
    <div ref={box} className="pointer-events-auto absolute top-0 left-0 z-10 origin-top-left">
      <div className="flex flex-col whitespace-pre-wrap break-normal [font-kerning:normal]">
        <div ref={mount} className="cursor-text [&_p]:m-0 [&_.ProseMirror]:outline-none" />
      </div>
    </div>
  );
}
