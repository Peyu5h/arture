import { Button, TooltipProvider } from "@arture/ui";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Actions } from "@/components/actions";
import { EditorHeader } from "@/components/editor-header";
import { Side, useSide } from "@/components/frame/side";
import { bringBack } from "@/components/history/restore";
import { useKeep } from "@/components/history/use-versions";
import { leaveFirst, takeFirst } from "@/lib/first-ask";
import { docHref, localDocs } from "@/lib/local-docs";
import { takeOver } from "@/video/handoff";
import { beginSample, bringFile, canRead, nameIt, TAKES } from "./bring";
import { COMMANDS, GROUPS } from "./commands";
import { ContentPanel } from "./form/content";
import { openResume } from "./open";
import { Stage } from "./page/stage";
import { SaveMenu } from "./save-menu";
import type { ResumeSession } from "./session";
import { CheckPanel } from "./side/check";
import { DesignPanel } from "./side/design";
import { type Panel, panels } from "./side/list";
import { Start } from "./start";
import { watchThumbnail } from "./thumbnail";
import { useSession } from "./use-session";

// read when they are asked for
const AskPanel = dynamic(() => import("./ask/panel"), { ssr: false });
const HistoryPanel = dynamic(() => import("@/components/history/panel"), { ssr: false });
const Library = dynamic(() => import("@/components/library/library"), { ssr: false });

export function ResumeEditor({ id }: { id: string }) {
  const [s, setSession] = useState<ResumeSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    let close: (() => void) | undefined;
    if (!localDocs.get(id)) localDocs.createResume({ id });
    openResume(id, abort.signal)
      .then((made) => {
        if (!made) return;
        const { session } = made;
        const unwatch = watchThumbnail(session);
        close = () => {
          unwatch();
          made.close();
        };
        setSession(session);
        const [file] = takeOver(id);
        const sample = takeFirst(id);
        if (file) void bringFile(session, file);
        else if (sample) void beginSample(session, sample);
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
        <EditorHeader id={id} what="resume" steps={s} onSearch={() => s?.set("searching", true)}>
          <SaveMenu s={s} />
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

function Work({ s }: { s: ResumeSession }) {
  useSession(s);
  const { cv, jumps, picking } = s;
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const side = useSide<Panel>(s.id, "content");
  const { show } = side;
  useKeep(s.id, s.ydoc);
  useEffect(() => {
    if (jumps) show("content");
  }, [jumps, show]);
  useEffect(() => {
    if (!picking) return;
    input.current?.click();
    s.set("picking", false);
  }, [s, picking]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || !(e.metaKey || e.ctrlKey)) return;
      if (e.key === "k") s.set("searching", true);
      else if (e.key.toLowerCase() === "z") (e.shiftKey ? s.redo : s.undo)();
      else if (e.key === "y") s.redo();
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [s]);
  const bring = (file?: File) => file && void bringFile(s, file);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: drop target; the button is the way in for keys
    <div
      className="flex min-h-0 flex-1 max-md:flex-col"
      onDragOver={(e) => e.dataTransfer.types.includes("Files") && e.preventDefault()}
      onDrop={(e) => {
        const file = [...e.dataTransfer.files].find(canRead);
        if (!file) return;
        e.preventDefault();
        bring(file);
      }}
    >
      <input
        ref={input}
        type="file"
        accept={TAKES}
        aria-label="Choose a resume"
        className="hidden"
        onChange={(e) => {
          bring(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <Side
        side={side}
        items={panels(s.checks.filter((c) => c.must).length)}
        ask={<AskPanel s={s} focus={side.asks} onClose={() => side.show(null)} />}
      >
        {(panel) =>
          panel === "content" ? (
            <ContentPanel s={s} />
          ) : panel === "design" ? (
            <DesignPanel s={s} />
          ) : panel === "check" ? (
            <CheckPanel s={s} onGo={() => show("content")} />
          ) : (
            <HistoryPanel
              id={s.id}
              ydoc={s.ydoc}
              onRestore={(was) => cv.edit(() => bringBack(s.ydoc, was, "resume"))}
            />
          )
        }
      </Side>
      <main className="relative isolate min-h-0 min-w-0 flex-1 overflow-hidden bg-canvas">
        <Stage s={s} />
        {cv.empty && <Start s={s} onFile={() => input.current?.click()} />}
        {s.importing && (
          <p
            role="status"
            className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-md border border-border bg-surface px-3 py-1.5 text-xs"
          >
            Reading the file…
          </p>
        )}
      </main>
      {s.library && (
        <Library
          kind="resume"
          open
          onOpenChange={(open) => s.set("library", open)}
          onPick={async (t) => {
            if (await beginSample(s, t.id)) return nameIt(s);
            // what is written here stays; the template becomes one of its own
            const made = localDocs.createResume();
            leaveFirst(made.id, t.id);
            router.push(docHref(made));
          }}
        />
      )}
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
      <p className="text-sm">This resume could not be opened.</p>
      <p className="mt-1 text-fg-muted text-xs">{error}</p>
      <Button className="mt-4" onClick={() => location.reload()}>
        Try again
      </Button>
    </div>
  </div>
);
