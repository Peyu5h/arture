import { Button, TooltipProvider } from "@arture/ui";
import { useEffect, useRef, useState } from "react";
import { CommandSearch } from "@/components/command-search";
import { EditorHeader } from "@/components/editor-header";
import { localDocs } from "@/lib/local-docs";
import { isImageFile } from "@/lib/store-file";
import { takeOver } from "@/video/handoff";
import { addPictures, bringPages } from "./bring";
import { COMMANDS, GROUPS } from "./commands";
import { type Drawer, Drawers } from "./drawers";
import { FindBar } from "./find-bar";
import { openPdf } from "./open";
import { PagesPanel } from "./pages-panel";
import { PropsPanel } from "./panel";
import { PasswordWindow } from "./password";
import { SaveMenu } from "./save/menu";
import type { PdfSession } from "./session";
import { SignWindow } from "./sign/window";
import { Stage } from "./stage";
import { Start } from "./start";
import { watchThumbnail } from "./thumbnail";
import { Toolbar } from "./toolbar";
import { useSession } from "./use-session";

export function PdfEditor({ id }: { id: string }) {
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
        if (files.length) void bringPages(session, files);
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
      <div className="flex h-dvh flex-col bg-bg text-fg">
        <EditorHeader id={id} what="PDF" steps={s}>
          {s ? (
            <SaveMenu s={s} />
          ) : (
            <Button size="sm" disabled>
              Save
            </Button>
          )}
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
  // on a phone one of the two panels at a time, over the lower half
  const [drawer, setDrawer] = useState<Drawer | null>(null);
  const { picking, empty } = s;
  useEffect(() => {
    if (picking === undefined) return;
    after.current = picking ?? undefined;
    pages.current?.click();
    // asked for once; nobody says when a file window is closed without choosing
    s.set("picking", undefined);
  }, [s, picking]);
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
      <Toolbar s={s} onPicture={() => picture.current?.click()} />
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
      <div className="relative flex min-h-0 flex-1" inert={!!s.busy}>
        {!empty && <PagesPanel s={s} open={drawer === "Pages"} />}
        <main className="relative isolate min-w-0 flex-1 overflow-hidden bg-canvas">
          <Stage s={s} />
          {empty && <Start s={s} onPick={() => pages.current?.click()} />}
          {s.finding && <FindBar s={s} />}
          {s.busy && (
            <p
              role="status"
              className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs"
            >
              {s.busy}…
            </p>
          )}
        </main>
        {!empty && <PropsPanel s={s} open={drawer === "Settings"} />}
      </div>
      {!empty && <Drawers open={drawer} onOpen={setDrawer} />}
      {s.asking && <PasswordWindow key={String(s.asking.again)} asking={s.asking} />}
      {s.signing && <SignWindow s={s} where={s.signing} />}
      <CommandSearch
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
