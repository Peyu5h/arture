import { Button, TooltipProvider } from "@arture/ui";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Actions } from "@/components/actions";
import { EditorHeader } from "@/components/editor-header";
import { Side, useSide } from "@/components/frame/side";
import { ToolRow } from "@/components/frame/tools";
import { useWide } from "@/components/frame/wide";
import { useKeep } from "@/components/history/use-versions";
import { takeFirst } from "@/lib/first-ask";
import { localDocs } from "@/lib/local-docs";
import { isImageFile } from "@/lib/store-file";
import { takeOver } from "@/video/handoff";
import { addPictures, beginReady, bringPages } from "./bring";
import { COMMANDS, GROUPS } from "./commands";
import { openPdf } from "./open";
import { PropsPanel } from "./panel";
import { PasswordWindow } from "./password";
import { SaveMenu } from "./save/menu";
import { ScanOffer } from "./scan/offer";
import type { PdfSession } from "./session";
import { PANELS, type Panel } from "./side/list";
import { SidePanel } from "./side/panel";
import { SignWindow } from "./sign/window";
import { Stage } from "./stage";
import { Start } from "./start";
import { watchThumbnail } from "./thumbnail";
import { ToolBar } from "./tool-bar";
import { useSession } from "./use-session";

// read when it is asked for
const ScanWindow = dynamic(() => import("./scan/window"), { ssr: false });
const AskPanel = dynamic(() => import("./ask/panel"), { ssr: false });
// there is room for the tools in the header
const ROOMY = 1024;

export function PdfEditor({ id }: { id: string }) {
  const wide = useWide(ROOMY);
  const [s, setSession] = useState<PdfSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    let close: (() => void) | undefined;
    if (!localDocs.get(id)) localDocs.createPdf({ id });
    openPdf(id, abort.signal)
      .then((made) => {
        if (!made) return;
        const { session } = made;
        const unwatch = watchThumbnail(session);
        close = () => {
          unwatch();
          made.close();
        };
        setSession(session);
        if (process.env.NODE_ENV === "development") Object.assign(window, { pdf: session });
        const files = takeOver(id);
        const ready = takeFirst(id);
        if (files.length) void bringPages(session, files);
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
      <div className="flex h-editor flex-col bg-bg text-fg">
        <EditorHeader
          id={id}
          what="PDF"
          steps={s}
          middle={wide && s && <ToolBar s={s} />}
          onSearch={() => s?.set("searching", true)}
        >
          {s ? <SaveMenu s={s} /> : <Button disabled>Save</Button>}
        </EditorHeader>
        {error ? (
          <Failed error={error} />
        ) : s ? (
          <Work s={s} />
        ) : (
          <div aria-busy className="flex-1 bg-canvas" />
        )}
      </div>
    </TooltipProvider>
  );
}

function Work({ s }: { s: PdfSession }) {
  useSession(s);
  const pages = useRef<HTMLInputElement>(null);
  // the page that chosen files go after
  const after = useRef<string>(undefined);
  const picture = useRef<HTMLInputElement>(null);
  const wide = useWide(ROOMY);
  const side = useSide<Panel>(s.id, "pages");
  const { show } = side;
  useKeep(s.id, s.engine.ydoc);
  const { picking, picturing, finding, empty } = s;
  useEffect(() => {
    if (picking === undefined) return;
    after.current = picking ?? undefined;
    pages.current?.click();
    // asked for once; nobody says when a file window is closed without choosing
    s.set("picking", undefined);
  }, [s, picking]);
  useEffect(() => {
    if (!picturing) return;
    picture.current?.click();
    s.set("picturing", false);
  }, [s, picturing]);
  useEffect(() => {
    if (!finding) return;
    show("find");
    s.set("finding", false);
  }, [s, finding, show]);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: drop target; the buttons are the way in for keys
    <div
      className="flex min-h-0 flex-1 flex-col"
      onDragOver={(e) => e.dataTransfer.types.includes("Files") && e.preventDefault()}
      onDrop={(e) => {
        const files = [...e.dataTransfer.files];
        if (!files.length) return;
        e.preventDefault();
        // pictures land where they are dropped, files after the last page
        if (empty || !files.every(isImageFile)) return void bringPages(s, files);
        const { clientX, clientY } = e;
        void addPictures(s, files, { clientX, clientY });
      }}
    >
      <input
        ref={pages}
        type="file"
        multiple
        accept=".pdf,application/pdf,image/*"
        aria-label="Choose files"
        className="hidden"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void bringPages(s, files, after.current);
        }}
      />
      <input
        ref={picture}
        type="file"
        multiple
        accept="image/*"
        aria-label="Choose pictures"
        className="hidden"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          void addPictures(s, files);
        }}
      />
      <div className="flex min-h-0 flex-1 max-md:flex-col" inert={!!s.busy}>
        <Side
          side={side}
          items={PANELS}
          ask={<AskPanel s={s} focus={side.asks} onClose={() => side.show(null)} />}
        >
          {(panel) => <SidePanel s={s} panel={panel} />}
        </Side>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          {!wide && (
            <ToolRow>
              <ToolBar s={s} />
            </ToolRow>
          )}
          <div className="relative isolate min-h-0 flex-1 overflow-hidden bg-canvas">
            <Stage s={s} />
            <ScanOffer s={s} />
            {empty && <Start s={s} onPick={() => pages.current?.click()} />}
            {s.busy && (
              <p
                role="status"
                className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs"
              >
                {s.busy}…
              </p>
            )}
          </div>
        </main>
        {!empty && wide && (
          <aside
            aria-label="Settings"
            className="w-[280px] shrink-0 overflow-y-auto border-border border-l bg-surface"
          >
            <PropsPanel s={s} />
          </aside>
        )}
      </div>
      {s.asking && <PasswordWindow key={String(s.asking.again)} asking={s.asking} />}
      {s.scanning && <ScanWindow s={s} />}
      {s.signing && <SignWindow s={s} where={s.signing} />}
      <Actions
        ctx={s}
        commands={COMMANDS}
        groups={GROUPS}
        open={s.searching}
        onOpenChange={(o) => s.set("searching", o)}
      />
    </div>
  );
}

const Failed = ({ error }: { error: string }) => (
  <div role="alert" className="grid flex-1 place-items-center p-6 text-center">
    <div className="max-w-sm">
      <p className="text-sm">This file could not be opened.</p>
      <p className="mt-1 text-fg-muted text-xs">{error}</p>
      <Button className="mt-4" onClick={() => location.reload()}>
        Try again
      </Button>
    </div>
  </div>
);
