"use client";

import { Button, TooltipProvider } from "@arture/ui";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { asked } from "@/lib/first-ask";
import { localDocs } from "@/lib/local-docs";
import { Toolbar } from "./bar/toolbar";
import { Export, ExportButton } from "./files/export";
import { Find } from "./find";
import { Footer } from "./footer";
import { FormulaBar } from "./formula-bar";
import { Grid } from "./grid";
import { Header } from "./header";
import { openSession } from "./open";
import type { Session } from "./session";
import { watchThumbnail } from "./thumbnail";

const AskPanel = dynamic(() => import("./ask/panel").then((m) => m.AskPanel), { ssr: false });

export function SheetEditor({ id }: { id: string }) {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [find, setFind] = useState<{ replacing: boolean; n: number } | null>(null);
  // goes up each time the message box is asked for; once open the agent stays, so its work goes on
  const [asks, setAsks] = useState(0);
  const [asking, setAsking] = useState(false);
  const ask = (on: boolean) => {
    setAsking(on);
    if (on) setAsks((n) => n + 1);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: once for each sheet
  useEffect(() => {
    if (asked(id) || (localDocs.get(id)?.chat && matchMedia("(min-width: 1024px)").matches))
      ask(true);
  }, [id]);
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
        <Header id={id} session={session} asking={asking} onAsk={() => ask(!asking)}>
          {session ? <Export s={session} /> : <ExportButton disabled />}
        </Header>
        {error ? (
          <Failed error={error} />
        ) : session ? (
          <main className="flex min-h-0 flex-1 flex-col">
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
              {asks > 0 && (
                <div
                  hidden={!asking}
                  className="w-80 shrink-0 border-border border-l bg-surface max-lg:absolute max-lg:inset-y-0 max-lg:right-0 max-lg:z-20 max-sm:w-full max-sm:border-l-0"
                >
                  <AskPanel s={session} focus={asks} onClose={() => ask(false)} />
                </div>
              )}
            </div>
            <Footer s={session} />
          </main>
        ) : (
          <Skeleton />
        )}
      </div>
    </TooltipProvider>
  );
}

function Failed({ error }: { error: string }) {
  return (
    <main role="alert" className="grid flex-1 place-items-center">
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
