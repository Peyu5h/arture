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
import { useCallback, useEffect, useRef, useState } from "react";
import { CommandSearch } from "@/components/command-search";
import { EditorHeader } from "@/components/editor-header";
import { localDocs } from "@/lib/local-docs";
import { takeOver } from "@/video/handoff";
import { bring } from "./bring";
import { COMMANDS } from "./commands";
import { GROUPS } from "./commands/command";
import { BackButton, useFromDesign } from "./export/back";
import { ExportMenu } from "./export/menu";
import { bindKeys } from "./keys";
import { isNode } from "./node/make";
import { FillPanel, NodePanel } from "./node/panel";
import { openSession } from "./open";
import { Options } from "./options/options";
import { DevelopPanel } from "./panel/develop";
import { Layers } from "./panel/layers";
import { type Panel, Rail } from "./rail";
import type { Session } from "./session";
import { ShortcutsButton } from "./shortcuts-dialog";
import { SizeWindow } from "./size";
import { Stage } from "./stage/stage";
import { Start } from "./start";
import { watchThumbnail } from "./thumbnail";
import { useSession } from "./use-session";
import { ViewBar } from "./view-bar";

export function PhotoEditor({ id }: { id: string }) {
  const [s, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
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
        if (files.length) void bring(session, files);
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
        className="flex h-dvh flex-col bg-bg text-fg"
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
        <EditorHeader id={id} what="photo" steps={s} tools={<ShortcutsButton />}>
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
      <ExportMenu {...props} quiet={back} />
      {back && <BackButton s={props.s} />}
    </>
  );
}

const SIDE = "flex min-h-0 flex-col bg-surface";
function Work({ s, onImport }: { s: Session; onImport: () => void }) {
  useSession(s);
  const [panel, setPanel] = useState<Panel | null>(null);
  const { defaultLayout, onLayoutChanged } = useDefaultLayout({
    id: "arture:photo-layout",
    storage: localStorage,
  });
  const { layer } = s;
  const searching = (open: boolean) => s.set("window", open ? "search" : null);
  const adjust = layer ? (
    <>
      {isNode(layer) && <NodePanel key={layer.id} s={s} layer={layer} />}
      {layer.type === "fill" && <FillPanel s={s} layer={layer} />}
      <DevelopPanel key={`${layer.id} light`} s={s} layer={layer} />
    </>
  ) : (
    <p className="p-3 text-fg-subtle text-xs">
      {s.photo.empty
        ? "Light, colours and looks appear here once there is a picture."
        : "Choose a layer to change its light and colours."}
    </p>
  );
  return (
    <div className="flex min-h-0 flex-1 max-md:flex-col">
      <Rail s={s} panel={panel} onPanel={setPanel} />
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <Options s={s} />
        <div className="relative isolate min-h-0 flex-1 overflow-hidden bg-canvas">
          <Stage s={s} />
          {s.photo.empty ? <Start s={s} onImport={onImport} /> : <ViewBar s={s} />}
        </div>
        {panel && (
          <aside
            aria-label={panel === "adjust" ? "Adjust" : "Layers"}
            inert={!!s.busy}
            className={cn(SIDE, "h-[45dvh] shrink-0 border-border border-t md:hidden")}
          >
            {panel === "adjust" ? (
              <div className="min-h-0 overflow-y-auto">{adjust}</div>
            ) : (
              <Layers s={s} onImport={onImport} />
            )}
          </aside>
        )}
      </main>
      <aside
        aria-label="Settings and layers"
        inert={!!s.busy}
        className="w-[280px] shrink-0 border-border border-l bg-surface max-md:hidden"
      >
        <ResizableGroup
          orientation="vertical"
          className="h-full"
          {...(defaultLayout && { defaultLayout })}
          onLayoutChanged={onLayoutChanged}
        >
          <ResizablePanel id="adjust" minSize={160} className={SIDE}>
            <div className="min-h-0 flex-1 overflow-y-auto">{adjust}</div>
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
      <CommandSearch
        ctx={s}
        commands={COMMANDS}
        groups={GROUPS}
        open={s.window === "search"}
        onOpenChange={searching}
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
    <div className="w-11 border-border border-r bg-surface max-md:hidden" />
    <div className="grid flex-1 place-items-center bg-canvas p-10">
      <div className="aspect-4/3 w-full max-w-2xl animate-pulse rounded-xs bg-surface-hover" />
    </div>
    <div className="w-[280px] border-border border-l bg-surface max-md:hidden" />
  </div>
);
