"use client";

import { Button, cn, Tooltip, TooltipProvider } from "@arture/ui";
import {
  CaseSensitive,
  ChevronLeft,
  Circle,
  Frame,
  Hand,
  Minus,
  MousePointer2,
  Plus,
  Redo2,
  Shapes,
  Sparkle,
  Square,
  Sticker,
  Type,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ModeSwitch } from "@/components/theme-switch";
import { localDocs } from "@/lib/local-docs";
import { type OpenDoc, openDoc } from "./doc";
import { InsertPanel, type Tab } from "./insert/panel";
import { DRAG_TYPE, placeById } from "./insert/place";
import { Inspector } from "./inspector";
import { watchThumbnail } from "./thumbnail";
import { type Tool, type UiState, Viewport } from "./viewport";

const icon = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true };
const TOOLS: { id: Tool; label: string; key: string; Icon: typeof Square }[] = [
  { id: "select", label: "Select", key: "V", Icon: MousePointer2 },
  { id: "frame", label: "Frame", key: "F", Icon: Frame },
  { id: "rect", label: "Rectangle", key: "R", Icon: Square },
  { id: "ellipse", label: "Ellipse", key: "O", Icon: Circle },
  { id: "text", label: "Text", key: "T", Icon: Type },
  { id: "hand", label: "Hand", key: "H", Icon: Hand },
];
const INSERT: { id: Tab; label: string; Icon: typeof Square }[] = [
  { id: "elements", label: "Elements", Icon: Shapes },
  { id: "icons", label: "Icons", Icon: Sparkle },
  { id: "stickers", label: "Stickers", Icon: Sticker },
  { id: "text", label: "Text styles", Icon: CaseSensitive },
];
const EMPTY: UiState = { tool: "select", zoom: 1, selection: [], version: 0 };
const noop = () => () => {};

export function Editor({ docId }: { docId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [doc, setDoc] = useState<OpenDoc | null>(null);
  const [vp, setVp] = useState<Viewport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panel, setPanel] = useState<Tab | null>("elements");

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
      <div
        className={cn(
          "grid h-dvh grid-rows-[40px_1fr] bg-bg text-fg",
          panel ? "grid-cols-[48px_288px_1fr_280px]" : "grid-cols-[48px_1fr_280px]",
        )}
      >
        <header className="col-span-full flex items-center gap-2 border-border border-b bg-surface px-2">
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
            {doc ? "Saved on this device" : "Opening"}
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
            <div className="mx-1 h-4 w-px bg-border" />
            <ModeSwitch />
          </div>
        </header>

        <nav
          aria-label="Tools"
          className="flex flex-col items-center gap-1 border-border border-r bg-surface py-2"
        >
          {TOOLS.map(({ id, label, key, Icon }) => (
            <Tooltip key={id} label={label} keys={key} side="right">
              <button
                type="button"
                aria-label={label}
                aria-pressed={ui.tool === id}
                onClick={() => vp?.setTool(id)}
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active",
                  ui.tool === id &&
                    "bg-accent text-accent-fg hover:bg-accent-hover hover:text-accent-fg",
                )}
              >
                <Icon {...icon} />
              </button>
            </Tooltip>
          ))}
          <div className="my-1 h-px w-6 bg-border" />
          {INSERT.map(({ id, label, Icon }) => (
            <Tooltip key={id} label={label} side="right">
              <button
                type="button"
                aria-label={label}
                aria-pressed={panel === id}
                onClick={() => setPanel(panel === id ? null : id)}
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-sm text-fg-muted transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-surface-active",
                  panel === id && "bg-surface-active text-fg",
                )}
              >
                <Icon {...icon} />
              </button>
            </Tooltip>
          ))}
        </nav>

        {panel && (
          <aside className="min-h-0 overflow-hidden border-border border-r bg-surface">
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
          className="relative overflow-hidden bg-canvas"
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
            <p className="pointer-events-none absolute inset-x-0 bottom-16 text-center text-fg-subtle text-xs">
              Empty page. Press R to draw a rectangle or T to add text.
            </p>
          )}
          {vp && (
            <div className="absolute right-3 bottom-3 flex items-center rounded-md border border-border bg-surface-raised p-0.5 shadow-float">
              <Button
                variant="ghost"
                size="xs"
                aria-label="Zoom out"
                onClick={() => vp.zoomTo(ui.zoom / 1.25)}
              >
                <Minus size={14} strokeWidth={1.5} />
              </Button>
              <button
                type="button"
                onClick={() => vp.fit()}
                title="Zoom to fit (Shift 1)"
                className="h-6 w-12 rounded-sm text-center text-xs tabular-nums hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring"
              >
                {Math.round(ui.zoom * 100)}%
              </button>
              <Button
                variant="ghost"
                size="xs"
                aria-label="Zoom in"
                onClick={() => vp.zoomTo(ui.zoom * 1.25)}
              >
                <Plus size={14} strokeWidth={1.5} />
              </Button>
            </div>
          )}
        </main>

        <aside aria-label="Inspector" className="overflow-y-auto border-border border-l bg-surface">
          {doc && vp ? (
            <Inspector engine={doc.engine} pageId={doc.pageId} vp={vp} ui={ui} />
          ) : (
            <PanelSkeleton />
          )}
        </aside>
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
