"use client";

import {
  Button,
  ResizableGroup,
  ResizableHandle,
  ResizablePanel,
  TooltipProvider,
  useDefaultLayout,
} from "@arture/ui";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Actions } from "@/components/actions";
import { EditorHeader } from "@/components/editor-header";
import { PanelHead, Side, useSide } from "@/components/frame/side";
import { ToolRow } from "@/components/frame/tools";
import { useWide } from "@/components/frame/wide";
import { useKeep } from "@/components/history/use-versions";
import { takeFirst } from "@/lib/first-ask";
import { localDocs } from "@/lib/local-docs";
import { takeOver } from "@/video/handoff";
import { beginReady, bring } from "./bring";
import { COMMANDS } from "./commands";
import { GROUPS } from "./commands/command";
import { BackButton, useFromDesign } from "./export/back";
import { ExportMenu } from "./export/menu";
import { bindKeys } from "./keys";
import { openSession } from "./open";
import { Options } from "./options/options";
import { AdjustPanel } from "./panel/adjust";
import { Layers } from "./panel/layers";
import type { Session } from "./session";
import { PANELS, type Panel } from "./side/list";
import { SidePanel } from "./side/panel";
import { SizeWindow } from "./size";
import { Stage } from "./stage/stage";
import { Start } from "./start";
import { watchThumbnail } from "./thumbnail";
import { ToolBar } from "./tool-bar";
import { useSession } from "./use-session";
import { ViewBar } from "./view-bar";

// read when it is asked for
const AskPanel = dynamic(() => import("./ask/panel"), { ssr: false });
// there is room for the tools in the header
const ROOMY = 1024;

export function PhotoEditor({ id }: { id: string }) {
  const [s, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const wide = useWide(ROOMY);
  const [exporting, setExporting] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const pick = useCallback(() => picker.current?.click(), []);

  useEffect(() => {
    const abort = new AbortController();
    let close: (() => void) | undefined;
    if (!localDocs.get(id)) localDocs.createPhoto({ id, w: 1080, h: 1080 });
    openSession(id, abort.signal)
      .then((made) => {
        if (!made) return;
        const { session } = made;
        const unwatch = watchThumbnail(session);
        const unbind = bindKeys(session);
        close = () => {
          unwatch();
          unbind();
          made.close();
        };
        setSession(session);
        if (process.env.NODE_ENV === "development") Object.assign(window, { photo: session });
        const files = takeOver(id);
        const ready = takeFirst(id);
        if (files.length) void bring(session, files);
        else if (ready) void beginReady(session, ready);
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

  return (
    <TooltipProvider>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: drop target; the button is the way in for keys */}
      <div
        className="flex h-editor flex-col bg-bg text-fg"
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) e.preventDefault();
        }}
        onDrop={(e) => {
          const files = [...e.dataTransfer.files];
          if (!files.length) return;
          e.preventDefault();
          if (s) void bring(s, files);
        }}
      >
        <EditorHeader
          id={id}
          what="photo"
          steps={s}
          middle={wide && s && <ToolBar s={s} />}
          onSearch={() => s?.set("window", "search")}
        >
          {s ? (
            <Exporter s={s} open={exporting} onOpenChange={setExporting} />
          ) : (
            <ExportMenu s={null} open={false} onOpenChange={setExporting} />
          )}
        </EditorHeader>
        <input
          ref={picker}
          type="file"
          multiple
          accept="image/*,.psd"
          className="hidden"
          aria-label="Choose pictures"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            if (s && files.length) void bring(s, files);
            e.target.value = "";
          }}
        />
        {error ? <Failed error={error} /> : s ? <Work s={s} onImport={pick} /> : <Skeleton />}
      </div>
    </TooltipProvider>
  );
}

function Exporter(props: { s: Session; open: boolean; onOpenChange: (o: boolean) => void }) {
  useSession(props.s);
  const back = useFromDesign(props.s.id);
  return (
    <>
      <ExportMenu {...props} />
      {back && <BackButton s={props.s} />}
    </>
  );
}

const SIDE = "flex min-h-0 flex-col bg-surface";
function Work({ s, onImport }: { s: Session; onImport: () => void }) {
  useSession(s);
  const wide = useWide(ROOMY);
  const side = useSide<Panel>(s.id);
  useKeep(s.id, s.ydoc);
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({
    id: "arture:photo-layout",
    storage: localStorage,
  });
  return (
    <div className="flex min-h-0 flex-1 max-md:flex-col">
      <Side
        side={side}
        items={PANELS}
        ask={<AskPanel s={s} focus={side.asks} onClose={() => side.show(null)} />}
      >
        {(panel) => <SidePanel s={s} panel={panel} onImport={onImport} />}
      </Side>
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {!wide && (
          <ToolRow>
            <ToolBar s={s} />
          </ToolRow>
        )}
        <Options s={s} />
        <div className="relative isolate min-h-0 flex-1 overflow-hidden bg-canvas">
          <Stage s={s} />
          {s.photo.empty ? <Start s={s} onImport={onImport} /> : <ViewBar s={s} />}
        </div>
      </main>
      <aside
        aria-label="Settings and layers"
        inert={!!s.busy}
        className="w-[280px] shrink-0 border-border border-l bg-surface max-lg:hidden"
      >
        <ResizableGroup
          orientation="vertical"
          className="h-full"
          {...(defaultLayout && { defaultLayout })}
          onLayoutChanged={onLayoutChanged}
        >
          <ResizablePanel id="adjust" minSize={160} className={SIDE}>
            <PanelHead title="Adjust" />
            <div className="min-h-0 flex-1 overflow-y-auto">
              <AdjustPanel s={s} />
            </div>
          </ResizablePanel>
          <ResizableHandle aria-label="Resize the layers" />
          <ResizablePanel
            id="layers"
            defaultSize={280}
            minSize={150}
            groupResizeBehavior="preserve-pixel-size"
            className={SIDE}
          >
            <Layers s={s} onImport={onImport} />
          </ResizablePanel>
        </ResizableGroup>
      </aside>
      <Actions
        ctx={s}
        commands={COMMANDS}
        groups={GROUPS}
        open={s.window === "search"}
        onOpenChange={(open) => s.set("window", open ? "search" : null)}
      />
      <SizeWindow s={s} />
    </div>
  );
}

const Failed = ({ error }: { error: string }) => (
  <div role="alert" className="grid flex-1 place-items-center p-6 text-center">
    <div className="max-w-sm">
      <p className="text-sm">This photo could not be opened.</p>
      <p className="mt-1 text-fg-muted text-xs">{error}</p>
      <Button className="mt-4" onClick={() => location.reload()}>
        Try again
      </Button>
    </div>
  </div>
);

const Skeleton = () => (
  <div aria-busy className="flex min-h-0 flex-1">
    <div className="w-18 border-border border-r bg-surface max-md:hidden" />
    <div className="grid flex-1 place-items-center bg-canvas p-10">
      <div className="aspect-4/3 w-full max-w-2xl animate-pulse rounded-xs bg-surface-hover" />
    </div>
    <div className="w-[280px] border-border border-l bg-surface max-lg:hidden" />
  </div>
);
