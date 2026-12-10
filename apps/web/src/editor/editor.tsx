"use client";

import { Button, cn, Tooltip, TooltipProvider } from "@arture/ui";
import { ChevronLeft, Redo2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ModeSwitch } from "@/components/theme-switch";
import { localDocs } from "@/lib/local-docs";
import { ContextBar } from "./context-bar";
import { type OpenDoc, openDoc } from "./doc";
import { Dock } from "./dock";
import { InsertPanel, type Tab } from "./insert/panel";
import { DRAG_TYPE, placeById } from "./insert/place";
import { Inspector } from "./inspector";
import { Layers } from "./layers";
import { Rail } from "./rail";
import { watchThumbnail } from "./thumbnail";
import { type UiState, Viewport } from "./viewport";

const icon = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true };
const EMPTY: UiState = { tool: "select", zoom: 1, selection: [], version: 0 };
const noop = () => () => {};

export function Editor({ docId }: { docId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<OpenDoc | null>(null);
  const [vp, setVp] = useState<Viewport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panel, setPanel] = useState<Tab | null>(null);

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
        unwatch = watchThumbnail(d.engine, d.pageId, (url) => {
          localDocs.setThumb(docId, url);
          localDocs.update(docId, {});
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
  const empty = engine && doc && engine.store.childIds(doc.pageId).length === 0;

  return (
    <TooltipProvider>
      <div className="flex h-dvh flex-col bg-bg text-fg">
        <header className="flex h-11 shrink-0 items-center gap-1 border-border border-b bg-surface px-2 md:gap-2">
          <Tooltip label="All designs">
            <Button asChild variant="ghost" size="icon" aria-label="All designs">
              <Link href="/app">
                <ChevronLeft {...icon} />
              </Link>
            </Button>
          </Tooltip>
          <TitleField docId={docId} />
          <span className="flex items-center gap-1.5 text-fg-subtle text-xs">
            <span
              aria-hidden
              className={cn("size-1.5 rounded-full", doc ? "bg-success" : "bg-fg-subtle")}
            />
            <span className="max-sm:sr-only">{doc ? "Saved on this device" : "Opening"}</span>
          </span>
          <div className="ml-auto flex items-center gap-1">
            <Tooltip label="Undo" keys="Mod Z">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Undo"
                disabled={!engine?.history.canUndo}
                onClick={() => engine?.history.undo()}
              >
                <Undo2 {...icon} />
              </Button>
            </Tooltip>
            <Tooltip label="Redo" keys="Mod Shift Z">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Redo"
                disabled={!engine?.history.canRedo}
                onClick={() => engine?.history.redo()}
              >
                <Redo2 {...icon} />
              </Button>
            </Tooltip>
            <div className="mx-1 h-4 w-px bg-border max-sm:hidden" />
            <div className="max-sm:hidden">
              <ModeSwitch />
            </div>
          </div>
        </header>

        <div className="relative flex min-h-0 flex-1 max-md:flex-col">
          <Rail panel={panel} onPanel={setPanel} />

          {panel && (
            <aside className="z-20 flex min-h-0 flex-col bg-surface max-md:absolute max-md:inset-x-0 max-md:bottom-[57px] max-md:h-[46%] max-md:border-border max-md:border-t md:w-[300px] md:shrink-0 md:border-border md:border-r">
              {doc && vp ? (
                <InsertPanel
                  tab={panel}
                  engine={doc.engine}
                  pageId={doc.pageId}
                  vp={vp}
                  onClose={() => setPanel(null)}
                />
              ) : (
                <PanelSkeleton />
              )}
            </aside>
          )}

          <main
            className="relative min-h-0 min-w-0 flex-1 overflow-hidden bg-canvas"
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes(DRAG_TYPE)) e.preventDefault();
            }}
            onDrop={(e) => {
              const id = e.dataTransfer.getData(DRAG_TYPE);
              if (!id || !vp || !doc) return;
              e.preventDefault();
              void placeById(vp, doc.engine, doc.pageId, id, e);
            }}
          >
            <canvas
              ref={canvasRef}
              tabIndex={0}
              aria-label="Design canvas"
              className="absolute inset-0 size-full touch-none outline-none"
            />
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
              <p className="pointer-events-none absolute inset-x-0 bottom-20 px-6 text-center text-fg-subtle text-xs">
                Empty page. Add from the panel, or press R for a rectangle and T for text.
              </p>
            )}
            {vp && engine && <ContextBar vp={vp} engine={engine} ui={ui} />}
            {vp && <Dock vp={vp} ui={ui} />}
          </main>

          <aside
            aria-label="Inspector"
            className="flex w-[264px] shrink-0 flex-col border-border border-l bg-surface max-lg:hidden"
          >
            {doc && vp ? (
              <>
                <div className="shrink-0">
                  <Inspector engine={doc.engine} pageId={doc.pageId} vp={vp} ui={ui} />
                </div>
                <Layers engine={doc.engine} pageId={doc.pageId} vp={vp} ui={ui} />
              </>
            ) : (
              <PanelSkeleton />
            )}
          </aside>
        </div>
      </div>
    </TooltipProvider>
  );
}

function TitleField({ docId }: { docId: string }) {
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const title = docs.find((d) => d.id === docId)?.title ?? "Untitled design";
  return (
    <input
      aria-label="Design title"
      defaultValue={title}
      key={title}
      onBlur={(e) => {
        const next = e.target.value.trim();
        if (next && next !== title) localDocs.update(docId, { title: next });
        else e.target.value = title;
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          e.currentTarget.value = title;
          e.currentTarget.blur();
        }
      }}
      className="h-7 w-48 truncate rounded-sm bg-transparent px-1.5 font-medium text-sm outline-none hover:bg-surface-hover focus:bg-surface focus:ring-1 focus:ring-ring"
    />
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
