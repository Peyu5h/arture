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
import { InsertPanel } from "./insert/panel";
import { DRAG_TYPE, placeById } from "./insert/place";
import { CanvasMenu, Palette } from "./menus";
import { AddPage, PageBar } from "./page-bar";
import { Pages } from "./pages";
import { type Panel, Rail } from "./rail";
import { SettingsPanel } from "./settings-panel";
import { bindCommands } from "./shortcuts";
import { loadRich, TextEditor } from "./text/text-editor";
import { watchThumbnail } from "./thumbnail";
import { Tools, Zoom } from "./toolbar";
import { addFiles, sync } from "./upload";
import { type UiState, Viewport } from "./viewport";

const AskPanel = dynamic(() => import("./ask/ask-panel").then((m) => m.AskPanel), {
  ssr: false,
  loading: () => <PanelSkeleton />,
});

const EMPTY: UiState = {
  tool: "select",
  zoom: 1,
  selection: [],
  version: 0,
  page: "",
  editing: null,
};
// beside the canvas, or under it on phones, where the page moves up to stay in view
const side =
  "z-20 min-h-0 shrink-0 flex-col border-border bg-surface max-md:order-1 max-md:border-t";
const noop = () => () => {};
// people who like the settings open keep them open
const SETTINGS = "arture:settings";
const wide = () => matchMedia("(min-width: 768px)").matches;
// the canvas keeps a useful width with a panel on both sides
const roomy = () => window.matchMedia("(min-width: 1024px)").matches;

export function Editor({ docId }: { docId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<OpenDoc | null>(null);
  const [vp, setVp] = useState<Viewport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [settings, setSettings] = useState(false);
  // how often the message box was asked for; each time it takes the caret
  const [asked, setAsked] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [palette, setPalette] = useState(false);

  // the agent is there from the start; on a phone only while there is no design to cover
  useEffect(() => {
    if (wide()) setPanel("ask");
    setSettings(roomy() && localStorage.getItem(SETTINGS) === "open");
  }, []);
  const showPanel = (p: Panel | null) => {
    setPanel(p);
    if (p && !roomy()) setSettings(false);
    if (p === "ask") setAsked((n) => n + 1);
  };
  const showSettings = (open: boolean) => {
    setSettings(open);
    // a phone or a tablet has room for one of them
    if (open && !roomy()) setPanel(null);
    if (roomy()) localStorage.setItem(SETTINGS, open ? "open" : "closed");
  };
  const keys = useRef<Record<string, () => void>>({});
  keys.current = {
    KeyK: () => setPalette((o) => !o),
    KeyJ: () => showPanel(panel === "ask" ? null : "ask"),
    Period: () => showSettings(!settings),
  };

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
        if (!d.engine.store.childIds(d.pageId).length) setPanel((p) => p ?? "ask");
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
      const run = (e.metaKey || e.ctrlKey) && keys.current[e.code];
      if (!run) return;
      e.preventDefault();
      run();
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
    // so the first double click on a text finds the editor already here
    const idle = window.requestIdleCallback?.(() => void loadRich(), { timeout: 5000 });
    const off = bindClipboard(vp, engine, () => ctxRef.current?.pageId ?? "");
    return () => {
      off();
      if (idle) cancelIdleCallback(idle);
    };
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
          settings={settings}
          onSettings={() => showSettings(!settings)}
          onPalette={() => setPalette(true)}
          exporting={exporting}
          onExporting={setExporting}
        />

        <div className="relative flex min-h-0 flex-1 max-md:flex-col">
          <Rail panel={panel} onPanel={showPanel} />

          <aside
            aria-label="Tools"
            hidden={!panel}
            className={cn(side, "flex max-md:h-[50%] md:w-[340px] md:border-r [&[hidden]]:hidden")}
          >
            {/* stays mounted behind the other panels, so a run goes on while you look for a photo */}
            {ctx && (
              <div className={cn("min-h-0 flex-1", panel !== "ask" && "hidden")}>
                <AskPanel ctx={ctx} docId={docId} focus={asked} onClose={() => setPanel(null)} />
              </div>
            )}
            {panel &&
              panel !== "ask" &&
              (doc && vp ? (
                <InsertPanel
                  tab={panel}
                  engine={doc.engine}
                  pageId={pageId}
                  vp={vp}
                  onClose={() => setPanel(null)}
                />
              ) : (
                <PanelSkeleton />
              ))}
          </aside>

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
                    "pointer-events-none absolute inset-x-0 px-6 text-center text-fg-subtle text-xs max-md:hidden",
                    // stacked pages put the add page tile at the bottom
                    vp?.stacked ? "top-2" : "bottom-3",
                  )}
                >
                  Empty page. Press R for a rectangle, T for text.
                </p>
              )}
              {ctx && ui.editing && (
                <TextEditor key={ui.editing} vp={ctx.vp} engine={ctx.engine} id={ui.editing} />
              )}
              {ctx && <AgentLayer vp={ctx.vp} engine={ctx.engine} />}
              {ctx && (
                <ContextBar
                  ctx={ctx}
                  ui={ui}
                  onAsk={() => showPanel("ask")}
                  onSettings={() => showSettings(true)}
                />
              )}
              {vp && engine && vp.stacked && <PageBar engine={engine} vp={vp} ui={ui} />}
              {vp?.stacked && <AddPage vp={vp} />}
            </div>
            {vp && engine && !vp.stacked && <Pages engine={engine} vp={vp} ui={ui} />}
          </main>

          {settings && (
            <aside
              aria-label="Inspector"
              className={cn(side, "flex max-md:h-[50%] md:w-[264px] md:border-l")}
            >
              {doc && vp ? (
                <SettingsPanel
                  engine={doc.engine}
                  pageId={pageId}
                  vp={vp}
                  ui={ui}
                  onClose={() => showSettings(false)}
                />
              ) : (
                <PanelSkeleton />
              )}
            </aside>
          )}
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
