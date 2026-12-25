import { Button } from "@arture/ui";
import { ArrowLeft, AudioLines, FileText } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { Session } from "../session";
import { openSubtitles, SUBTITLES } from "./files";
import { listen, placed, speechUrl, transcribed } from "./listen";

const ic = { strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

// three ways to the first captions, or to new ones in place of those there are
export function Start({
  session,
  onDone,
  onBack,
}: {
  session: Session;
  onDone: () => void;
  onBack?: () => void;
}) {
  const [text, setText] = useState("");
  const { listening } = session;
  const picker = useRef<HTMLInputElement>(null);
  const run = (made: Promise<boolean>) => void made.then((ok) => ok && onDone());

  if (listening)
    return (
      <div className="p-3">
        <p className="text-[13px] tabular-nums" role="status">
          Listening, {Math.round(listening.part * 100)}%
        </p>
        <div
          role="progressbar"
          aria-label="Making captions"
          aria-valuenow={Math.round(listening.part * 100)}
          className="mt-2 h-1 overflow-hidden rounded-full bg-surface-active"
        >
          <div className="h-full bg-fg" style={{ width: `${listening.part * 100}%` }} />
        </div>
        <Button className="mt-3 w-full" onClick={listening.stop}>
          Stop
        </Button>
      </div>
    );
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {onBack && (
        <div className="border-border border-b p-3">
          <p className="text-fg-muted text-xs">New captions take the place of the ones you have.</p>
          <Button className="mt-2" onClick={onBack}>
            <ArrowLeft {...ic} />
            Keep the ones I have
          </Button>
        </div>
      )}
      <Way title="From the sound">
        <Speech onMake={(url) => run(listen(session, (w) => transcribed(session, url, w)))} />
      </Way>
      <Way title="From a subtitle file">
        <Button className="w-full" onClick={() => picker.current?.click()}>
          <FileText {...ic} />
          Open SRT or VTT
        </Button>
        <input
          ref={picker}
          type="file"
          accept={SUBTITLES}
          className="hidden"
          aria-label="Choose a subtitle file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) run(openSubtitles(session, file));
          }}
        />
      </Way>
      <Way title="From your own words">
        <textarea
          aria-label="What is said"
          placeholder="Type or paste what is said"
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="block w-full resize-y rounded-sm border border-border-strong bg-bg px-2 py-1.5 text-[13px] outline-none placeholder:text-fg-muted hover:border-border-control focus:border-ring focus:ring-3 focus:ring-ring/20"
        />
        <Button
          className="w-full"
          disabled={!text.trim()}
          onClick={() => run(listen(session, (w) => placed(session, text, w)))}
        >
          Place the words
        </Button>
        <p className="text-fg-muted text-xs">They are spread over the parts that have sound.</p>
      </Way>
    </div>
  );
}

function Way({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 border-border border-b p-3 last:border-b-0">
      <h3 className="font-medium text-xs">{title}</h3>
      {children}
    </section>
  );
}

function Speech({ onMake }: { onMake: (url: string) => void }) {
  // undefined while asking, null when there is none
  const [url, setUrl] = useState<string | null>();
  useEffect(() => {
    let on = true;
    void speechUrl().then((u) => on && setUrl(u));
    return () => {
      on = false;
    };
  }, []);
  if (url === undefined)
    return <div aria-busy className="h-7 animate-pulse rounded-sm bg-surface-hover" />;
  if (url === null)
    return (
      <p className="text-fg-muted text-xs">
        Automatic captions are not set up here. Open a subtitle file or type the words instead.
      </p>
    );
  return (
    <>
      <Button variant="primary" className="w-full" onClick={() => onMake(url)}>
        <AudioLines {...ic} />
        Write what is said
      </Button>
      <p className="text-fg-muted text-xs">
        The sound of this edit is sent to a speech service. The picture is not.
      </p>
    </>
  );
}
