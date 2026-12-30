"use client";

import { Button, cn } from "@arture/ui";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { localDocs } from "@/lib/local-docs";
import { AgentLayer } from "./agent-layer";
import { bindClipboard } from "./clipboard";
import type { Ctx } from "./commands";
import { type OpenDoc, openDoc } from "./doc";
import { DRAG_TYPE } from "./insert/drag";
import { CanvasMenu } from "./menus";
import { AddPage, PageBar } from "./page-bar";
import { QuietStart } from "./quiet-start";
import type { Panel } from "./rail";
import { bindCommands } from "./shortcuts";
import { CanvasSkeleton, MAIN } from "./skeletons";
import { loadRich, TextEditor } from "./text/text-editor";
import { watchThumbnail } from "./thumbnail";
import { Tools, Zoom } from "./toolbar";
import { type UiState, Viewport } from "./viewport";

const ContextBar = dynamic(() => import("./context-bar").then((m) => m.ContextBar), {
  ssr: false,
});
const SlideDock = dynamic(() => import("./slides/dock").then((m) => m.SlideDock), {
  ssr: false,
  loading: () => <div aria-busy className="h-[104px] shrink-0 border-border border-t bg-surface" />,
});

export type Session = { engine: OpenDoc["engine"]; vp: Viewport; pageId: string };

// the canvas and everything on it: opens the design, then hands it to the frame around it
export function Workspace({
  docId,
  ctx,
  ui,
  onOpen,
  onAsk,
  onPanel,
  settings,
  onSettings,
}: {
  docId: string;
  ctx: Ctx | null;
  ui: UiState;
  onOpen: (s: Session) => void;
  onAsk: () => void;
  onPanel: (p: Panel) => void;
  settings: boolean;
  onSettings: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skeleton = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  useEffect(() => {
    let open: OpenDoc | null = null;
    let viewport: Viewport | null = null;
    let unwatch: (() => void) | undefined;
    const abort = new AbortController();
    const meta = localDocs.get(docId);
    openDoc(docId, meta ?? undefined, abort.signal)
      .then((d) => {
        if (abort.signal.aborted) return d.close();
        open = d;
        const page = d.engine.store.get(d.pageId)!;
        const blank = () => !d.engine.store.childIds(d.pageId).length;
        localDocs.ensure(docId, page.w, page.h, blank());
        unwatch = watchThumbnail(d.engine, d.pageId, (url, edited) => {
          localDocs.setThumb(docId, url);
          // opening alone is not an edit, so it must not move the design to the top
          if (edited) localDocs.update(docId, { blank: blank() || undefined });
        });
        const vp = new Viewport(
          canvasRef.current!,
          d.engine,
          d.pageId,
          meta?.deck ? { pages: "single" } : {},
        );
        viewport = vp;
        // the page takes the skeleton's place in one frame; the tools around it follow
        const off = vp.onPaint(() => {
          off();
          skeleton.current?.style.setProperty("display", "none");
          onOpen({ engine: d.engine, vp, pageId: d.pageId });
        });
      })
      .catch((e: unknown) => {
        if (!abort.signal.aborted) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      abort.abort();
      unwatch?.();
      viewport?.destroy();
      open?.close();
    };
  }, [docId, onOpen]);

  useEffect(() => bindCommands(() => ctxRef.current), []);

  const vp = ctx?.vp;
  const engine = ctx?.engine;
  useEffect(() => {
    if (!vp || !engine) return;
    return bindClipboard(vp, engine, () => ctxRef.current?.pageId ?? "");
  }, [vp, engine]);

  // the toolbar comes with the first selection; a click on a text is often half a double click
  const selected = ui.selection.length > 0;
  const [picked, setPicked] = useState(false);
  useEffect(() => {
    if (!selected) return;
    setPicked(true);
    void loadRich();
  }, [selected]);

  const empty = ctx && ctx.engine.store.childIds(ctx.pageId).length === 0;
  const first = ctx?.engine.store.pages().length === 1;
  return (
    <main
      className={MAIN}
      onDragOver={(e) => {
        const t = e.dataTransfer.types;
        if (t.includes(DRAG_TYPE) || t.includes("Files")) e.preventDefault();
      }}
      onDrop={(e) => {
        if (ctx && e.dataTransfer.files.length) {
          e.preventDefault();
          const files = [...e.dataTransfer.files];
          void import("./upload").then((m) => m.addFiles(ctx.vp, ctx.engine, ctx.pageId, files, e));
          return;
        }
        const id = e.dataTransfer.getData(DRAG_TYPE);
        if (!id || !ctx) return;
        e.preventDefault();
        void import("./insert/place").then((m) =>
          m.placeById(ctx.vp, ctx.engine, ctx.pageId, id, e),
        );
      }}
    >
      <div className="relative min-h-0 flex-1">
        <CanvasMenu ctx={ctx}>
          <canvas
            ref={canvasRef}
            tabIndex={0}
            aria-label="Design canvas"
            className="absolute inset-0 size-full touch-none outline-none"
          />
        </CanvasMenu>
        {!ctx && !error && <CanvasSkeleton ref={skeleton} />}
        {error && (
          <div role="alert" className="absolute inset-0 grid place-items-center">
            <div className="max-w-sm text-center">
              <p className="text-sm">This design could not be opened.</p>
              <p className="mt-1 text-fg-muted text-xs">{error}</p>
              <Button className="mt-4" onClick={() => location.reload()}>
                Try again
              </Button>
            </div>
          </div>
        )}
        {ctx && (
          <>
            <div className="absolute top-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-md border border-border bg-surface p-0.5 md:hidden">
              <Tools vp={ctx.vp} ui={ui} />
              <span className="mx-0.5 h-5 w-px bg-border" />
              <Zoom vp={ctx.vp} ui={ui} />
            </div>
            {empty &&
              (first ? (
                // out of the way of whatever is about to be drawn
                ui.tool === "select" && <QuietStart {...ctx} onPanel={onPanel} />
              ) : (
                <p
                  className={cn(
                    "pointer-events-none absolute inset-x-0 px-6 text-center text-fg-subtle text-xs max-md:hidden",
                    // stacked pages put the add page tile at the bottom
                    ctx.vp.stacked ? "top-2" : "bottom-3",
                  )}
                >
                  Empty page. Press R for a rectangle, T for text.
                </p>
              ))}
            {ui.editing && (
              <TextEditor key={ui.editing} vp={ctx.vp} engine={ctx.engine} id={ui.editing} />
            )}
            <AgentLayer vp={ctx.vp} engine={ctx.engine} />
            {picked && (
              <ContextBar
                ctx={ctx}
                ui={ui}
                onAsk={onAsk}
                settings={settings}
                onSettings={onSettings}
              />
            )}
            {ctx.vp.stacked && <PageBar engine={ctx.engine} vp={ctx.vp} ui={ui} />}
            {ctx.vp.stacked && <AddPage vp={ctx.vp} />}
          </>
        )}
      </div>
      {ctx && !ctx.vp.stacked && <SlideDock vp={ctx.vp} page={ctx.pageId} docId={docId} />}
    </main>
  );
}
