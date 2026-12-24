"use client";

import { Button, cn, TooltipProvider } from "@arture/ui";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { localDocs } from "@/lib/local-docs";
import { AgentLayer } from "./agent-layer";
import { bindClipboard } from "./clipboard";
import type { Ctx } from "./commands";
import { ContextBar } from "./context-bar";
import { type OpenDoc, openDoc } from "./doc";
import { EditorHeader } from "./header";
import { InsertPanel, type Tab } from "./insert/panel";
import { DRAG_TYPE, placeById } from "./insert/place";
import { Inspector } from "./inspector";
import { Layers } from "./layers";
import { CanvasMenu, Palette } from "./menus";
import { AddPage, PageBar } from "./page-bar";
import { Pages } from "./pages";
import { Rail } from "./rail";
import { bindCommands } from "./shortcuts";
import { TextEditor } from "./text/text-editor";
import { watchThumbnail } from "./thumbnail";
import { Tools, Zoom } from "./toolbar";
import { addFiles, sync } from "./upload";
import { type UiState, Viewport } from "./viewport";

// the agent client only loads once someone opens the dock
const AskPanel = dynamic(() => import("./ask/ask-panel").then((m) => m.AskPanel), { ssr: false });

const EMPTY: UiState = {
  tool: "select",
  zoom: 1,
  selection: [],
  version: 0,
  page: "",
  editing: null,
};
const noop = () => () => {};

export function Editor({ docId }: { docId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<OpenDoc | null>(null);
  const [vp, setVp] = useState<Viewport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panel, setPanel] = useState<Tab | null>(null);
  const [exporting, setExporting] = useState(false);
  const [palette, setPalette] = useState(false);
  const [ask, setAsk] = useState(false);

  // the panel starts open where there is room for it
  useEffect(() => {
    if (matchMedia("(min-width: 768px)").matches) setPanel("elements");
  }, []);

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
        localDocs.ensure(docId, page.w, page.h);
        unwatch = watchThumbnail(d.engine, d.pageId, (url, edited) => {
          localDocs.setThumb(docId, url);
          // opening alone is not an edit, so it must not move the design to the top
          if (edited) localDocs.update(docId, {});
        });
        viewport = new Viewport(canvasRef.current!, d.engine, d.pageId);
        setDoc(d);
        setVp(viewport);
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
  }, [docId]);

  const ui = useSyncExternalStore(
    vp?.subscribe ?? noop,
    vp?.getState ?? (() => EMPTY),
    () => EMPTY,
  );
  const engine = doc?.engine;
  const pageId = ui.page || doc?.pageId || "";
  const empty = engine && doc && engine.store.childIds(pageId).length === 0;
  const ctx = useMemo<Ctx | null>(
    () =>
      vp && engine
        ? {
            vp,
            engine,
            pageId,
            openExport: () => setExporting(true),
          }
        : null,
    [vp, engine, pageId],
  );
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  useEffect(() => {
    const offCommands = bindCommands(() => ctxRef.current);
    const onK = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.code === "KeyK") {
        e.preventDefault();
        setPalette((o) => !o);
      }
      if ((e.metaKey || e.ctrlKey) && e.code === "KeyJ") {
        e.preventDefault();
        setAsk((o) => !o);
      }
    };
    window.addEventListener("keydown", onK);
    return () => {
      offCommands();
      window.removeEventListener("keydown", onK);
    };
  }, []);

  useEffect(() => {
    if (!vp || !engine) return;
    // files added while offline or before sign-in get their cloud copy now
    void sync(engine);
    return bindClipboard(vp, engine, () => ctxRef.current?.pageId ?? "");
  }, [vp, engine]);

  return (
    <TooltipProvider>
      <div className="flex h-dvh flex-col bg-bg text-fg">
        <EditorHeader
          docId={docId}
          ready={!!doc}
          vp={vp}
          ui={ui}
          engine={engine}
          pageId={pageId}
          canExport={!!ctx}
          ask={ask}
          onAsk={() => setAsk((o) => !o)}
          onPalette={() => setPalette(true)}
          exporting={exporting}
          onExporting={setExporting}
        />

        <div className="relative flex min-h-0 flex-1 max-md:flex-col">
          <Rail panel={panel} onPanel={setPanel} />

          {panel && (
            <aside className="z-20 flex min-h-0 flex-col bg-surface max-md:absolute max-md:inset-x-0 max-md:bottom-[57px] max-md:h-[46%] max-md:border-border max-md:border-t md:w-[300px] md:shrink-0 md:border-border md:border-r">
              {doc && vp ? (
                <InsertPanel
                  tab={panel}
                  engine={doc.engine}
                  pageId={pageId}
                  vp={vp}
                  onClose={() => setPanel(null)}
                />
              ) : (
                <PanelSkeleton />
              )}
            </aside>
          )}

          <main
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-canvas"
            onDragOver={(e) => {
              const t = e.dataTransfer.types;
              if (t.includes(DRAG_TYPE) || t.includes("Files")) e.preventDefault();
            }}
            onDrop={(e) => {
              if (vp && doc && e.dataTransfer.files.length) {
                e.preventDefault();
                void addFiles(vp, doc.engine, pageId, [...e.dataTransfer.files], e);
                return;
              }
              const id = e.dataTransfer.getData(DRAG_TYPE);
              if (!id || !vp || !doc) return;
              e.preventDefault();
              void placeById(vp, doc.engine, pageId, id, e);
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
              {vp && doc && (
                <div className="absolute top-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-md border border-border bg-surface p-0.5 md:hidden">
                  <Tools vp={vp} ui={ui} />
                  <span className="mx-0.5 h-5 w-px bg-border" />
                  <Zoom vp={vp} ui={ui} />
                </div>
              )}
              {!doc && !error && <CanvasSkeleton />}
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
              {empty && (
                <p
                  className={cn(
                    "pointer-events-none absolute inset-x-0 px-6 text-center text-fg-subtle text-xs",
                    // stacked pages put the add page tile at the bottom
                    vp?.stacked ? "top-2 max-md:top-12" : "bottom-3",
                  )}
                >
                  Empty page.{" "}
                  <span className="max-md:hidden">
                    Add from the panel, or press R for a rectangle and T for text.
                  </span>
                  <span className="md:hidden">Tap a tab below to add something.</span>
                </p>
              )}
              {ctx && ui.editing && (
                <TextEditor key={ui.editing} vp={ctx.vp} engine={ctx.engine} id={ui.editing} />
              )}
              {ctx && <AgentLayer vp={ctx.vp} engine={ctx.engine} />}
              {ctx && <ContextBar ctx={ctx} ui={ui} />}
              {vp && engine && vp.stacked && <PageBar engine={engine} vp={vp} ui={ui} />}
              {vp?.stacked && <AddPage vp={vp} />}
            </div>
            {vp && engine && !vp.stacked && <Pages engine={engine} vp={vp} ui={ui} />}
          </main>

          <aside
            aria-label={ask ? "Assistant" : "Inspector"}
            className={cn(
              "flex shrink-0 flex-col border-border border-l bg-surface",
              ask
                ? "w-[360px] max-lg:fixed max-lg:inset-0 max-lg:top-12 max-lg:z-30 max-lg:w-auto"
                : "w-[264px] max-lg:hidden",
            )}
          >
            {ask && ctx ? (
              <AskPanel ctx={ctx} docId={docId} onClose={() => setAsk(false)} />
            ) : doc && vp ? (
              <>
                <div className="max-h-[62%] shrink-0 overflow-y-auto overscroll-contain border-border border-b">
                  <Inspector engine={doc.engine} pageId={pageId} vp={vp} ui={ui} />
                </div>
                <Layers engine={doc.engine} pageId={pageId} vp={vp} ui={ui} />
              </>
            ) : (
              <PanelSkeleton />
            )}
          </aside>
        </div>
      </div>
      <Palette ctx={ctx} open={palette} onOpenChange={setPalette} />
    </TooltipProvider>
  );
}

function CanvasSkeleton() {
  return (
    <div aria-busy className="absolute inset-0 grid place-items-center">
      <div className="aspect-square w-1/2 max-w-[480px] animate-pulse rounded-xs bg-surface-hover" />
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div aria-busy className="space-y-3 p-3">
      {[60, 100, 80].map((w) => (
        <div
          key={w}
          className="h-4 animate-pulse rounded-xs bg-surface-hover"
          style={{ width: `${w}%` }}
        />
      ))}
    </div>
  );
}
