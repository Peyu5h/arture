"use client";

import { cn, TooltipProvider } from "@arture/ui";
import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { AskLive } from "./ask-live";
import { AskShell, type Early } from "./ask-shell";
import type { Ctx } from "./commands";
import { EditorHeader } from "./header";
import { type Panel, Rail } from "./rail";
import { CanvasSkeleton, MAIN, PanelSkeleton } from "./skeletons";
import { startOf } from "./start";
import type { UiState } from "./viewport-types";
import type { Session } from "./workspace";

const Workspace = dynamic(() => import("./workspace").then((m) => m.Workspace), {
  ssr: false,
  loading: () => (
    <main className={cn(MAIN, "relative")}>
      <CanvasSkeleton />
    </main>
  ),
});
const InsertPanel = dynamic(() => import("./insert/panel").then((m) => m.InsertPanel), {
  ssr: false,
  loading: () => <PanelSkeleton />,
});
const SettingsPanel = dynamic(() => import("./settings-panel").then((m) => m.SettingsPanel), {
  ssr: false,
  loading: () => <PanelSkeleton />,
});
const Palette = dynamic(() => import("./menus").then((m) => m.Palette), { ssr: false });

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

// the frame is in the first html; the canvas, the agent and the other panels load into it
export function Editor({ docId }: { docId: string }) {
  const [session, setSession] = useState<Session | null>(null);
  // the agent is there from the start; on a phone only while there is no design to cover
  const [panel, setPanel] = useState<Panel | null>("ask");
  const [settings, setSettings] = useState(false);
  // how often the message box was asked for; each time it takes the caret
  const [asked, setAsked] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [palette, setPalette] = useState<boolean>();
  const early = useRef<Early>({});
  const [Live, setLive] = useState<typeof AskLive | null>(null);
  const start = useSyncExternalStore(
    noop,
    () => startOf(docId),
    () => "new" as const,
  );

  useLayoutEffect(() => {
    if (!wide() && startOf(docId) !== "new") setPanel(null);
    setSettings(roomy() && localStorage.getItem(SETTINGS) === "open");
    delete document.documentElement.dataset.design;
  }, [docId]);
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
    const onK = (e: KeyboardEvent) => {
      const run = (e.metaKey || e.ctrlKey) && keys.current[e.code];
      if (!run) return;
      e.preventDefault();
      run();
    };
    window.addEventListener("keydown", onK);
    return () => window.removeEventListener("keydown", onK);
  }, []);

  const onOpen = useCallback((s: Session) => {
    setSession(s);
    if (!s.engine.store.childIds(s.pageId).length) setPanel((p) => p ?? "ask");
    void import("./ask-live").then((m) => setLive(() => m.AskLive));
  }, []);
  const vp = session?.vp ?? null;
  const engine = session?.engine;
  const ui = useSyncExternalStore(
    vp?.subscribe ?? noop,
    vp?.getState ?? (() => EMPTY),
    () => EMPTY,
  );
  const pageId = ui.page || session?.pageId || "";
  const ctx = useMemo<Ctx | null>(
    () => (vp && engine ? { vp, engine, pageId, openExport: () => setExporting(true) } : null),
    [vp, engine, pageId],
  );

  return (
    <TooltipProvider>
      <div className="flex h-dvh flex-col bg-bg text-fg">
        <EditorHeader
          docId={docId}
          ready={!!session}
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
            className={cn(
              side,
              "flex max-md:h-[50%] md:w-[340px] md:border-r max-md:in-data-[design=made]:hidden [&[hidden]]:hidden",
            )}
          >
            {/* stays mounted behind the other panels, so a run goes on while you look for a photo */}
            <div className={cn("min-h-0 flex-1", panel !== "ask" && "hidden")}>
              {ctx && Live ? (
                <Live
                  early={early}
                  ctx={ctx}
                  docId={docId}
                  focus={asked}
                  onClose={() => setPanel(null)}
                />
              ) : (
                <AskShell
                  start={start}
                  early={early}
                  focus={asked}
                  onClose={() => setPanel(null)}
                />
              )}
            </div>
            {panel &&
              panel !== "ask" &&
              (ctx ? (
                <InsertPanel
                  tab={panel}
                  engine={ctx.engine}
                  pageId={pageId}
                  vp={ctx.vp}
                  onClose={() => setPanel(null)}
                />
              ) : (
                <PanelSkeleton />
              ))}
          </aside>

          <Workspace
            docId={docId}
            ctx={ctx}
            ui={ui}
            onOpen={onOpen}
            onAsk={() => showPanel("ask")}
            onSettings={() => showSettings(true)}
          />

          {settings && (
            <aside
              aria-label="Inspector"
              className={cn(side, "flex max-md:h-[50%] md:w-[264px] md:border-l")}
            >
              {ctx ? (
                <SettingsPanel
                  engine={ctx.engine}
                  pageId={pageId}
                  vp={ctx.vp}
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
      {palette !== undefined && <Palette ctx={ctx} open={palette} onOpenChange={setPalette} />}
    </TooltipProvider>
  );
}
