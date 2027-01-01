import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@arture/ui";
import { useEffect, useRef, useState } from "react";
import { CommandItems } from "@/components/command-items";
import { command as canvasCommand } from "@/editor/commands";
import { loadRich, TextEditor } from "@/editor/text/text-editor";
import { Viewport } from "@/editor/viewport";
import { Cropping } from "./crop/cropping";
import { FormLayer } from "./form/layer";
import { bindKeys } from "./keys";
import { NoteCard } from "./note/card";
import type { PdfSession } from "./session";
import { bindPointer } from "./tool/bind";
import { bindTouch } from "./tool/touch";
import { useSession } from "./use-session";
import { fitWidth, keepWidth } from "./view";
import { WordsBar } from "./words-bar";

const LAYER = "copy cut paste duplicate - front forward backward back - lock - delete".split(" ");
const PAGE = "paste select-all".split(" ");

// the pages under each other, with everything that lies over them
export function Stage({ s }: { s: PdfSession }) {
  useSession(s);
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!host.current || !canvas.current) return;
    const vp = new Viewport(canvas.current, s.engine, s.pages[0]?.id ?? "", {
      pages: "stacked",
      draw: s.draw,
    });
    s.attach(vp);
    fitWidth(vp);
    const room = new ResizeObserver(() => keepWidth(vp));
    room.observe(canvas.current);
    const offs = [
      bindTouch(host.current, s),
      bindPointer(host.current, s),
      bindKeys(s),
      () => room.disconnect(),
    ];
    setReady(true);
    void loadRich();
    return () => {
      for (const off of offs) off();
      s.detach();
      vp.destroy();
      setReady(false);
    };
  }, [s]);

  // the first pages of a file are shown as wide as they fit
  const { empty, vp } = s;
  useEffect(() => {
    if (!empty && vp) fitWidth(vp);
  }, [empty, vp]);

  const editing = vp?.state.editing;
  const ctx = vp &&
    s.page && { vp, engine: s.engine, pageId: s.page.id, openExport: () => s.set("saving", "all") };
  return (
    <div ref={host} className="absolute inset-0">
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <canvas
            ref={canvas}
            tabIndex={0}
            aria-label="Pages of the file"
            className="absolute inset-0 size-full touch-none outline-none"
          />
        </ContextMenuTrigger>
        {ctx && (
          <ContextMenuContent aria-label="Page actions">
            <CommandItems
              ctx={ctx}
              find={canvasCommand}
              ids={s.engine.selected.length ? LAYER : PAGE}
            />
          </ContextMenuContent>
        )}
      </ContextMenu>
      {ready && vp && <FormLayer s={s} />}
      {ready && vp && editing && (
        <TextEditor key={editing} vp={vp} engine={s.engine} id={editing} />
      )}
      {ready && vp && <WordsBar s={s} />}
      {ready && vp && <NoteCard s={s} />}
      {ready && s.cropping && <Cropping key={s.cropping} s={s} id={s.cropping} />}
    </div>
  );
}
