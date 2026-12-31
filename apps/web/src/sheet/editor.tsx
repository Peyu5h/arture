"use client";

import { Button, TooltipProvider } from "@arture/ui";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { EditorHeader } from "@/components/editor-header";
import { Side, useSide } from "@/components/frame/side";
import { localDocs } from "@/lib/local-docs";
import { Toolbar } from "./bar/toolbar";
import { Export, ExportButton } from "./files/export";
import { Find } from "./find";
import { Footer } from "./footer";
import { FormulaBar } from "./formula-bar";
import { Grid } from "./grid";
import { openSession } from "./open";
import { PANELS, type Panel } from "./panels/list";
import type { Session } from "./session";
import { ShortcutsButton } from "./shortcuts";
import { watchThumbnail } from "./thumbnail";

const PanelBody = dynamic(() => import("./panels/panel").then((m) => m.PanelBody), { ssr: false });
const AskPanel = dynamic(() => import("./ask/panel").then((m) => m.AskPanel), { ssr: false });

export function SheetEditor({ id }: { id: string }) {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [find, setFind] = useState<{ replacing: boolean; n: number } | null>(null);
  const side = useSide<Panel>(id);
  const onFind = useCallback(
    (replacing: boolean) => setFind((f) => ({ replacing, n: (f?.n ?? 0) + 1 })),
    [],
  );

  useEffect(() => {
    const abort = new AbortController();
    let close: (() => void) | undefined;
    if (!localDocs.get(id)) localDocs.createSheet({ id });
    openSession(id, abort.signal)
      .then((s) => {
        if (!s) return;
        const unwatch = watchThumbnail(s);
        close = () => {
          unwatch();
          s.close();
        };
        setSession(s);
      })
      .catch(
        (e: unknown) =>
          !abort.signal.aborted && setError(e instanceof Error ? e.message : String(e)),
      );
    return () => {
      abort.abort();
      close?.();
      setSession(null);
    };
  }, [id]);

  return (
    <TooltipProvider>
      <div className="flex h-dvh flex-col bg-bg text-fg">
        <EditorHeader id={id} what="sheet" steps={session} tools={<ShortcutsButton />}>
          {session ? <Export s={session} /> : <ExportButton disabled />}
        </EditorHeader>
        <div className="relative flex min-h-0 flex-1 max-md:flex-col">
          <Side
            side={side}
            items={PANELS}
            ask={
              session && <AskPanel s={session} focus={side.asks} onClose={() => side.show(null)} />
            }
          >
            {(panel) => session && <PanelBody panel={panel} s={session} />}
          </Side>
          {error ? (
            <Failed error={error} />
          ) : session ? (
            <main className="flex min-h-0 min-w-0 flex-1 flex-col">
              <Toolbar s={session} />
              <FormulaBar s={session} />
              <div className="relative flex min-h-0 flex-1">
                <Grid key={session.id} s={session} onFind={onFind} />
                {find && (
                  <Find
                    key={find.n}
                    s={session}
                    replacing={find.replacing}
                    onClose={() => {
                      setFind(null);
                      session.find = null;
                      session.changed();
                      session.focus();
                    }}
                  />
                )}
              </div>
              <Footer s={session} />
            </main>
          ) : (
            <Skeleton />
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}

function Failed({ error }: { error: string }) {
  return (
    <main role="alert" className="grid flex-1 place-items-center p-6">
      <div className="max-w-sm text-center">
        <p className="text-sm">This sheet could not be opened.</p>
        <p className="mt-1 text-fg-muted text-xs">{error}</p>
        <Button className="mt-4" onClick={() => location.reload()}>
          Try again
        </Button>
      </div>
    </main>
  );
}

// the bars and the lines of a grid, where they will be
function Skeleton() {
  return (
    <main aria-busy className="flex min-h-0 flex-1 flex-col bg-surface">
      <div className="h-10 shrink-0 border-border border-b" />
      <div className="h-8 shrink-0 border-border border-b" />
      <div className="min-h-0 flex-1 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:104px_24px]" />
      <div className="h-9 shrink-0 border-border border-t" />
    </main>
  );
}
