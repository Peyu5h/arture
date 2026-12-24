"use client";

import { useChat } from "@ai-sdk/react";
import { APPROACH_IDS } from "@arture/ai-client";
import { applyOps, copyOps, type Engine, LOCAL } from "@arture/engine";
import { cn } from "@arture/ui";
import { Shimmer } from "@arture/ui/agent";
import { X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { images } from "@/lib/images";
import { drawThumbnail } from "../thumbnail";
import { subject } from "./brief";
import { type Designer, designer, doing } from "./designer";
import { explain } from "./explain";
import { keepPhotos } from "./tools";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

// the page as its designer works on it
function Live({ d }: { d: Designer }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let frame = 0;
    const draw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (ref.current) drawThumbnail(d.engine, d.page, ref.current, 480);
      });
    };
    draw();
    const off = [d.engine.store.subscribe(draw), images.onLoad(draw)];
    document.fonts.addEventListener("loadingdone", draw);
    return () => {
      cancelAnimationFrame(frame);
      for (const o of off) o();
      document.fonts.removeEventListener("loadingdone", draw);
    };
  }, [d]);
  return <canvas ref={ref} className="max-h-full max-w-full rounded-xs" />;
}

function Draft({ d, onUse }: { d: Designer; onUse: () => void }) {
  const { messages, status, error, regenerate } = useChat({ chat: d.chat });
  const step = doing(messages, status);
  const drawn = d.engine.store.childIds(d.page).length > 0;
  const ready = drawn && (!step || !!error);
  return (
    <li>
      <button
        type="button"
        aria-label={error && !drawn ? `Try the ${d.label} draft again` : `Use the ${d.label} draft`}
        title={error ? explain(error).text : undefined}
        disabled={!ready && !error}
        onClick={ready ? onUse : () => void regenerate()}
        className="group flex w-full flex-col gap-1.5 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
      >
        <span
          className={cn(
            "grid aspect-4/5 w-full place-items-center overflow-hidden rounded-sm bg-canvas p-1 ring-1 ring-border transition-shadow",
            ready && "group-hover:ring-fg-subtle group-active:ring-selection",
            !drawn && !error && "animate-pulse",
          )}
        >
          {drawn && <Live d={d} />}
        </span>
        <span className="flex flex-col text-2xs leading-tight">
          <span className="font-medium text-fg">{d.label}</span>
          <span className="truncate text-fg-muted">
            {error && !drawn ? "Failed, try again" : ready ? "Use this" : <Shimmer>{step}</Shimmer>}
          </span>
        </span>
      </button>
    </li>
  );
}

// three designers on the same brief at once; picking one puts its page on yours in one undo step
export function DraftPicker(p: {
  engine: Engine;
  pageId: string;
  host: string;
  docId: string;
  brief: string;
  onClose: () => void;
}) {
  const { engine, pageId, host, docId, brief, onClose } = p;
  const page = engine.store.get(pageId);
  const [size] = useState({ w: page?.w ?? 1080, h: page?.h ?? 1350 });
  const team = useMemo(
    () => APPROACH_IDS.map((a) => designer({ host, docId }, a, subject(brief), size)),
    [host, docId, brief, size],
  );
  useEffect(() => {
    // a dev double mount cancels the first start, so nobody is asked twice
    const t = setTimeout(() => {
      for (const d of team) d.start();
    });
    return () => {
      clearTimeout(t);
      for (const d of team) d.stop();
    };
  }, [team]);

  const use = (d: Designer) => {
    const from = d.engine.store.get(d.page);
    const background = from?.type === "page" ? from.background : "#ffffff";
    const ops = [
      { op: "update", id: pageId, props: { background } },
      ...copyOps(d.engine.store, d.page, pageId),
    ];
    // a batch holds 60 ops, so a rich design lands in several, grouped into one undo step
    const ids: Record<string, string> = {};
    engine.history.beginGroup();
    for (let i = 0; i < ops.length; i += 60)
      applyOps(
        engine,
        { label: `Draft: ${d.label}`, ops: ops.slice(i, i + 60) },
        { origin: LOCAL, ids },
      );
    engine.history.endGroup();
    void keepPhotos(engine);
    onClose();
  };
  return (
    <section
      aria-label="Three drafts"
      className="m-3 rounded-md border border-border bg-surface p-2.5"
    >
      <header className="mb-2 flex items-center gap-1">
        <h3 className="min-w-0 flex-1 truncate font-medium text-xs">
          Three designers on “{subject(brief)}”
        </h3>
        <button
          type="button"
          aria-label="Close drafts"
          onClick={onClose}
          className="grid size-6 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          <X {...icon} />
        </button>
      </header>
      <ul className="grid grid-cols-3 gap-2">
        {team.map((d) => (
          <Draft key={d.approach} d={d} onUse={() => use(d)} />
        ))}
      </ul>
    </section>
  );
}
