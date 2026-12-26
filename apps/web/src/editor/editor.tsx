"use client";

import { cn, TooltipProvider } from "@arture/ui";
import dynamic from "next/dynamic";
import {
  Suspense,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { takeFirst } from "@/lib/first-ask";
import { slideWork } from "./ask/deck/slide-work";
import type { AskLive } from "./ask-live";
import { AskShell, type Early } from "./ask-shell";
import type { Ctx } from "./commands";
import { EditorHeader } from "./header";
import { type Panel, Rail } from "./rail";
import { CanvasSkeleton, MAIN, PanelSkeleton } from "./skeletons";
import { SETTINGS, startOf } from "./start";
import type { UiState } from "./viewport-types";
import { warm } from "./warm";
import type { Session } from "./workspace";

// the engine on its own as well, so it starts before the rest and not in one long task with it
const Workspace = dynamic(
  () => Promise.all([import("./workspace"), import("@arture/engine")]).then(([m]) => m.Workspace),
  {
    ssr: false,
    loading: () => (
      <main className={cn(MAIN, "relative")}>
        <CanvasSkeleton />
      </main>
    ),
  },
);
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
const wide = () => matchMedia("(min-width: 768px)").matches;
// the canvas keeps a useful width with a panel on both sides
const roomy = () => matchMedia("(min-width: 1024px)").matches;
// and room for the settings to be there from the start, xl in the classes below
const ample = () => matchMedia("(min-width: 1280px)").matches;

// the frame is in the first html; the canvas, the agent and the other panels load into it
export function Editor({ docId }: { docId: string }) {
  const [session, setSession] = useState<Session | null>(null);
  // the agent is there from the start; on a phone only while there is no design to cover
  const [panel, setPanel] = useState<Panel | null>("ask");
  // nobody knows before the first paint how wide the window is
  const [settings, setSettings] = useState<boolean>();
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
    const kept = localStorage.getItem(SETTINGS);
    setSettings(kept === "open" ? roomy() : kept !== "closed" && ample());
    delete document.documentElement.dataset.design;
    delete document.documentElement.dataset.settings;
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
  useEffect(() => slideWork.seen(() => setPanel("ask")), []);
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

  const onOpen = useCallback(
    (s: Session) => {
      const job = takeFirst(docId);
      if (job) void import("./first-job").then((m) => m.firstJob(s, job));
      // the page is drawn; the tools around it come in steps that a tap can go between
      startTransition(() => {
        setSession(s);
        if (job) {
          setSettings(true);
          if (!roomy()) setPanel(null);
        } else if (!s.engine.store.childIds(s.pageId).length) setPanel((p) => p ?? "ask");
      });
    },
    [docId],
  );
  const live = useCallback(async () => {
    const { AskLive } = await import("./ask-live");
    await early.current.held;
    startTransition(() => setLive(() => AskLive));
  }, []);
  useEffect(() => {
    if (!session) return;
    return warm([
      // files added while offline or before sign-in get their cloud copy now
      () => import("./upload").then((m) => m.sync(session.engine)),
      () => import("./ask-live"),
      () => import("./text/rich"),
      () => import("./context-bar"),
      () => import("./insert/panel"),
      () => import("./settings-panel"),
    ]);
  }, [session]);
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
  const empty = engine ? !engine.store.childIds(pageId).length : start === "new";
  // there is a conversation to show, or a layer it is about
  const talking = panel === "ask" && (start === "chat" || ui.selection.length > 0);
  useEffect(() => {
    if (talking) void live();
  }, [talking, live]);

  return (
    <TooltipProvider>
      <div className="flex h-dvh flex-col bg-bg text-fg">
        {/* a boundary each, so the page wakes up in short steps */}
        <Suspense>
          <EditorHeader
            docId={docId}
            ready={!!session}
            vp={vp}
            ui={ui}
            engine={engine}
            pageId={pageId}
            canExport={!!ctx}
            settings={!!settings}
            onSettings={() => showSettings(!settings)}
            onPalette={() => setPalette(true)}
            exporting={exporting}
            onExporting={setExporting}
          />
        </Suspense>

        <div className="relative flex min-h-0 flex-1 max-md:flex-col">
          <Suspense>
            <Rail panel={panel} onPanel={showPanel} />
          </Suspense>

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
              <Suspense>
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
                    docId={docId}
                    start={start === "chat" ? start : empty ? "new" : "made"}
                    early={early}
                    onTouch={live}
                    focus={asked}
                    onClose={() => setPanel(null)}
                  />
                )}
              </Suspense>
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
            onPanel={showPanel}
            settings={!!settings}
            onSettings={() => showSettings(true)}
          />

          {settings !== false && (
            <aside
              aria-label="Inspector"
              className={cn(
                side,
                "flex max-md:h-[50%] md:w-[264px] md:border-l",
                settings === undefined && "max-xl:hidden in-data-[settings=closed]:hidden",
              )}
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
