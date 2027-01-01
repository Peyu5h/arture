"use client";

import {
  Button,
  cn,
  ResizableGroup,
  ResizableHandle,
  ResizablePanel,
  TooltipProvider,
  useDefaultLayout,
} from "@arture/ui";
import dynamic from "next/dynamic";
import { type ReactNode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Actions } from "@/components/actions";
import { EditorRail } from "@/components/frame/rail";
import { PanelHead } from "@/components/frame/side";
import { useKeep } from "@/components/history/use-versions";
import { typing } from "@/editor/on";
import { asked, takeFirst } from "@/lib/first-ask";
import { localDocs } from "@/lib/local-docs";
import { ACCEPT, addFiles } from "./add-media";
import { isSubtitles, openSubtitles } from "./captions/files";
import { focusLine } from "./captions/focus";
import { COMMANDS, type Ctx, GROUPS, ON_THE_PICTURE } from "./commands";
import { ExportButton, ExportMenu } from "./export/menu";
import { takeOver } from "./handoff";
import { Header } from "./header";
import { bindKeys } from "./keys";
import { MediaPanel } from "./panel/media";
import { NAMES, type Panel, type Shelf } from "./panel/names";
import { SHELVES } from "./panel/shelves";
import { openSession, type Session } from "./session";
import { Stage } from "./stage/stage";
import { watchThumbnail } from "./thumbnail";
import { Timeline } from "./timeline/timeline";
import { TimelineView } from "./timeline/view";
import { Transport } from "./transport";

const wide = (px: number) => matchMedia(`(min-width: ${px}px)`).matches;
const TITLES: Record<Shelf, string> = {
  media: "Media",
  text: "Text",
  stickers: "Stickers and shapes",
  transitions: "Transitions",
  effects: "Effects",
  animations: "Animations",
  sounds: "Sounds",
  captions: "Captions",
  templates: "Templates",
  history: "History",
  adjust: "Adjust",
};
const SIDE =
  "z-20 flex min-h-0 flex-col bg-surface md:w-[300px] md:shrink-0 xl:w-[340px] md:border-border md:border-r";
const OVER = "max-md:absolute max-md:inset-0";
// on a phone the settings lie over the timeline, so the picture they change stays in sight
const BELOW =
  "max-md:fixed max-md:inset-x-0 max-md:bottom-[calc(57px+env(safe-area-inset-bottom))] max-md:h-[48dvh] max-md:border-t max-md:border-border";
// comes with the first look at it, or with a conversation to go on with
const AskPanel = dynamic(() => import("./ask/panel").then((m) => m.AskPanel), {
  ssr: false,
  loading: () => <PanelSkeleton />,
});

const Inspector = dynamic(() => import("./inspector").then((m) => m.Inspector), {
  ssr: false,
  loading: () => <PanelSkeleton />,
});

export function VideoEditor({ id }: { id: string }) {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>(() =>
    asked(id) ? "ask" : wide(768) ? (localDocs.get(id)?.chat ? "ask" : "media") : null,
  );
  const [asks, setAsks] = useState(0);
  // once open the agent stays, so its work goes on behind another panel
  const agent = useRef(false);
  agent.current ||= panel === "ask";
  const open = (p: Panel | null) => {
    setPanel(p);
    if (p === "ask") setAsks((n) => n + 1);
  };
  useKeep(id, session?.ydoc);
  const [exporting, setExporting] = useState(false);
  const [searching, setSearching] = useState(false);
  const view = useMemo(() => new TimelineView(), []);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let close: (() => void) | undefined;
    const abort = new AbortController();
    const meta = localDocs.get(id) ?? localDocs.createVideo({ id });
    openSession(id, meta, abort.signal)
      .then((made) => {
        if (abort.signal.aborted) return made.close();
        const unwatch = watchThumbnail(made.session);
        close = () => {
          unwatch();
          made.close();
        };
        setSession(made.session);
        const files = takeOver(id);
        if (files.length) void addFiles(made.session, files);
        const template = takeFirst(id)?.replace(/^template /, "");
        if (template) {
          setPanel(wide(768) ? "templates" : null);
          void import("./panel/template").then((m) => m.startFrom(made.session, template));
        }
      })
      .catch((e: unknown) => {
        if (!abort.signal.aborted) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      abort.abort();
      close?.();
      setSession(null);
    };
  }, [id]);

  const ctx = useMemo<Ctx | null>(
    () =>
      session && {
        session,
        view,
        openExport: () => setExporting(true),
        search: () => setSearching(true),
      },
    [session, view],
  );
  useEffect(() => bindKeys(() => ctx), [ctx]);

  const Shown = panel && SHELVES[panel];
  const pick = useCallback(() => picker.current?.click(), []);
  useEffect(
    () =>
      session?.subscribe(() => {
        const { tool } = session;
        if (tool?.name !== "type") return;
        // captions are typed in their list, where their times are kept
        if (session.tl.store.clip(tool.id)?.type === "caption") {
          session.use(null);
          setPanel("captions");
          focusLine(tool.id);
          // a panel covers the picture on a phone
        } else if (!wide(768)) setPanel(null);
      }),
    [session],
  );

  return (
    <TooltipProvider>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: drop target; the import button is the accessible path */}
      <div
        className="flex h-editor flex-col bg-bg text-fg"
        onPointerDownCapture={(e) => {
          // before a press selects anything else, what is being typed goes to what it was typed for
          const el = document.activeElement;
          if (el instanceof HTMLElement && typing(el) && !el.contains(e.target as Node)) el.blur();
        }}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) e.preventDefault();
        }}
        onDrop={(e) => {
          const files = [...e.dataTransfer.files];
          if (!files.length) return;
          e.preventDefault();
          if (!session) return;
          const said = files.find(isSubtitles);
          if (said) void openSubtitles(session, said).then((ok) => ok && setPanel("captions"));
          const rest = files.filter((f) => !isSubtitles(f));
          if (rest.length) void addFiles(session, rest);
        }}
      >
        <Header id={id} session={session} onSearch={() => setSearching(true)}>
          {session ? (
            <ExportMenu session={session} open={exporting} onOpenChange={setExporting} />
          ) : (
            <ExportButton disabled />
          )}
        </Header>
        <input
          ref={picker}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          aria-label="Choose media to import"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            if (session && files.length) void addFiles(session, files);
            e.target.value = "";
          }}
        />

        <Split
          top={
            <div className="relative flex min-h-0 flex-1 max-md:flex-col">
              <div className="flex max-md:hidden">
                <EditorRail items={NAMES} panel={panel} met={agent.current} onPanel={open} />
              </div>
              {agent.current && (
                <div className={cn(SIDE, OVER)} hidden={panel !== "ask"}>
                  {ctx ? (
                    <AskPanel ctx={ctx} focus={asks} onClose={() => setPanel(null)} />
                  ) : (
                    <PanelSkeleton />
                  )}
                </div>
              )}
              {panel && panel !== "ask" && (
                // biome-ignore lint/a11y/useKeyWithClickEvents: a key pressed on a tile clicks it too
                <aside
                  aria-label={TITLES[panel]}
                  className={cn(SIDE, panel === "adjust" ? BELOW : OVER)}
                  onClick={(e) => {
                    // it covers the picture on a phone. transitions stay, to go on every cut
                    if (wide(768) || panel === "transitions") return;
                    if ((e.target as Element).closest("[data-tile]")) setPanel(null);
                  }}
                >
                  <PanelHead title={TITLES[panel]} onClose={() => setPanel(null)} />
                  {!session ? (
                    <PanelSkeleton />
                  ) : panel === "media" ? (
                    <MediaPanel session={session} onImport={pick} />
                  ) : Shown ? (
                    <Suspense fallback={<PanelSkeleton />}>
                      <Shown session={session} />
                    </Suspense>
                  ) : (
                    <div className="min-h-0 overflow-y-auto">
                      {ctx && <Inspector ctx={ctx} onPanel={setPanel} />}
                    </div>
                  )}
                </aside>
              )}
              <main className="relative isolate min-h-0 min-w-0 flex-1 overflow-hidden bg-canvas">
                {error ? (
                  <Failed error={error} />
                ) : ctx ? (
                  <Stage
                    ctx={ctx}
                    onImport={pick}
                    onTemplates={() => setPanel("templates")}
                    onMore={() => setPanel("adjust")}
                  />
                ) : (
                  <StageSkeleton />
                )}
              </main>
              <aside
                aria-label="Inspector"
                className="w-[264px] shrink-0 overflow-y-auto border-border border-l bg-surface max-lg:hidden"
              >
                {ctx ? <Inspector ctx={ctx} onPanel={setPanel} /> : <PanelSkeleton />}
              </aside>
            </div>
          }
          bottom={
            ctx ? (
              <>
                <Transport ctx={ctx} />
                <Timeline ctx={ctx} />
              </>
            ) : (
              <TimelineSkeleton />
            )
          }
        />
        <div className="md:hidden">
          <EditorRail items={NAMES} panel={panel} met={agent.current} onPanel={open} />
        </div>
        <Actions
          ctx={ctx}
          commands={COMMANDS}
          groups={GROUPS}
          more={ON_THE_PICTURE}
          open={searching}
          onOpenChange={setSearching}
        />
      </div>
    </TooltipProvider>
  );
}

function Split({ top, bottom }: { top: ReactNode; bottom: ReactNode }) {
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({
    id: "arture:video-layout",
    storage: localStorage,
  });
  return (
    <ResizableGroup
      orientation="vertical"
      className="min-h-0 flex-1"
      {...(defaultLayout && { defaultLayout })}
      onLayoutChanged={onLayoutChanged}
    >
      <ResizablePanel id="stage" minSize={180} className="flex flex-col">
        {top}
      </ResizablePanel>
      <ResizableHandle aria-label="Resize the timeline" />
      <ResizablePanel
        id="timeline"
        defaultSize={300}
        minSize={150}
        groupResizeBehavior="preserve-pixel-size"
        className="isolate flex flex-col"
      >
        {bottom}
      </ResizablePanel>
    </ResizableGroup>
  );
}

function Failed({ error }: { error: string }) {
  return (
    <div role="alert" className="absolute inset-0 grid place-items-center">
      <div className="max-w-sm text-center">
        <p className="text-sm">This video could not be opened.</p>
        <p className="mt-1 text-fg-muted text-xs">{error}</p>
        <Button className="mt-4" onClick={() => location.reload()}>
          Try again
        </Button>
      </div>
    </div>
  );
}

function StageSkeleton() {
  return (
    <div aria-busy className="absolute inset-0 grid place-items-center p-4">
      <div className="aspect-video max-h-full w-full max-w-[720px] animate-pulse rounded-[2px] bg-surface-hover" />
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

function TimelineSkeleton() {
  return (
    <div aria-busy className="flex-1 space-y-2 bg-surface p-3 pt-14 pl-20">
      <div className="h-14 w-2/3 animate-pulse rounded-sm bg-surface-hover" />
      <div className="h-11 w-2/5 animate-pulse rounded-sm bg-surface-hover" />
    </div>
  );
}
