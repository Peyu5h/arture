"use client";

import { type Engine, isBent, replaceText } from "@arture/engine";
import type { NodeOf, TextRun } from "@arture/schema";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { fallbackCss } from "@/lib/indic-fonts";
import { on } from "../on";
import type { Viewport } from "../viewport";
import { plain, runsToDoc } from "./doc";
import { fitText } from "./fit";

const VALIGN = { top: "flex-start", middle: "center", bottom: "flex-end" } as const;
export const loadRich = () => import("./rich");

// a run as the rich editor draws it (extension.ts)
const look = (r: Partial<TextRun>): CSSProperties => ({
  fontFamily: fallbackCss(r.font!),
  fontWeight: r.weight,
  fontSize: r.size,
  color: r.color,
  ...(r.italic && { fontStyle: "italic" }),
  ...(r.underline && { textDecoration: "underline" }),
  ...(r.spacing && { letterSpacing: r.spacing }),
});

// a dom editor laid exactly over a text layer: same box, fonts, line boxes and zoom.
// edits land in the document at idle and on close as one undo step
export function TextEditor({ vp, engine, id }: { vp: Viewport; engine: Engine; id: string }) {
  const box = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const keys = useRef<HTMLTextAreaElement>(null);
  // the text as typed so far, until the rich editor is here to take over
  const [early, setEarly] = useState<readonly TextRun[] | null>(() => {
    const n = engine.store.get(id);
    return n?.type === "text" ? n.runs : null;
  });

  useEffect(() => {
    const text = () => {
      const n = engine.store.get(id);
      return n?.type === "text" ? n : null;
    };
    const start = text();
    const input = keys.current;
    const el = box.current;
    if (!start || !input || !el || !mount.current) return;
    engine.history.beginGroup();
    let rich: ReturnType<Awaited<ReturnType<typeof loadRich>>["openRich"]> | null = null;
    let open = true;
    let timer = 0;
    input.value = plain(start.runs);
    const now = () => replaceText(start.runs, input.value);
    // shortcuts pressed on part of the text, for the rich editor to do when it is here
    const styled: { from: number; to: number; key?: string }[] = [];
    const pick = () => ({ from: input.selectionStart, to: input.selectionEnd });
    const commit = () => {
      clearTimeout(timer);
      const n = text();
      if (!n) return;
      const runs = rich ? rich.runs(n.runs[0]!) : now();
      if (JSON.stringify(runs) === JSON.stringify(n.runs)) return;
      vp.apply("Edit text", [{ op: "update", id, props: { runs, ...fitText(n, runs) } }]);
    };
    const soon = () => {
      clearTimeout(timer);
      timer = window.setTimeout(commit, 400);
    };
    const type = () => {
      setEarly(now());
      soon();
    };
    let composing = false;
    // escape closes and keeps the layer selected; mod enter closes too
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        vp.editText(null);
      } else if (!rich && (e.metaKey || e.ctrlKey) && /^[biu]$/i.test(e.key)) {
        e.preventDefault();
        styled.push({ ...pick(), key: `Mod-${e.key.toLowerCase()}` });
      }
    };
    const offs = [
      on(el, "keydown", onKey),
      on(input, "input", type),
      on(input, "compositionstart", () => {
        composing = true;
      }),
      on(input, "compositionend", () => {
        composing = false;
        void upgrade();
      }),
    ];
    const upgrade = async () => {
      const { openRich } = await loadRich();
      if (!open || rich || composing || !mount.current) return;
      rich = openRich(mount.current, now(), [...styled, pick()], soon);
      flushSync(() => setEarly(null));
    };
    input.focus({ preventScroll: true });
    input.setSelectionRange(vp.editAll ? 0 : input.value.length, input.value.length);
    void upgrade();

    const place = (n: NodeOf<"text">) => {
      const s = vp.screenBox(id);
      if (!s) return;
      const z = s.w / n.w;
      el.style.transform = `translate(${s.x}px, ${s.y}px) scale(${z})`;
      el.style.width = `${n.w}px`;
      const inner = el.firstElementChild as HTMLElement;
      inner.style.transform = n.rotation ? `rotate(${n.rotation}deg)` : "";
      inner.style.transformOrigin = `${n.w / 2}px ${n.h / 2}px`;
      // a bent line is written straight, over the middle of its box
      const bent = isBent(n);
      Object.assign(words.current!.style, {
        // a line that grows with its words does so while it is typed
        width: bent || n.autoSize === "width" ? "max-content" : "",
        minWidth: "100%",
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
    offs.push(
      vp.onPaint(() => {
        const n = text();
        if (n) place(n);
      }),
    );

    return () => {
      open = false;
      commit();
      for (const off of offs) off();
      rich?.destroy();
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
      <div className="flex flex-col whitespace-pre-wrap break-normal [font-kerning:normal] [text-rendering:geometricPrecision]">
        <div ref={words}>
          <div ref={mount} className="cursor-text [&_p]:m-0 [&_.ProseMirror]:outline-none" />
          {early &&
            runsToDoc(early).content?.map((p, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: lines have no identity
              <p key={i} className="m-0">
                {p.content?.map((t, k) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: nor do their runs
                  <span key={k} style={look(t.marks?.[0]?.attrs ?? {})}>
                    {t.text}
                  </span>
                )) ?? <br />}
              </p>
            ))}
        </div>
        {early && (
          <textarea
            ref={keys}
            aria-label="Edit text"
            className="absolute inset-0 resize-none text-base opacity-0"
          />
        )}
      </div>
    </div>
  );
}
