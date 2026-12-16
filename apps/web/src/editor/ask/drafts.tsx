"use client";

import { applyOps, Engine, LOCAL } from "@arture/engine";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { drawThumbnail } from "../thumbnail";
import { explain } from "./explain";
import { agentTicket } from "./ticket";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
const SLOTS = ["a", "b", "c"];
const Drafts = z.object({
  ok: z.literal(true),
  drafts: z.array(
    z.object({
      label: z.string(),
      background: z.string(),
      ops: z.array(z.record(z.string(), z.unknown())),
    }),
  ),
});
type Draft = z.infer<typeof Drafts>["drafts"][number] & { scratch: Engine; page: string };

// asks the agent for three drafts of a brief; each comes back as ops for the real page
async function fetchDrafts(host: string, docId: string, body: unknown) {
  const { ticket } = await agentTicket();
  const scheme = host.startsWith("localhost") ? "http" : "https";
  const url = `${scheme}://${host}/agents/arture-agent/${encodeURIComponent(docId)}/drafts`;
  const r = await fetch(`${url}?ticket=${encodeURIComponent(ticket ?? "")}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text().catch(() => "")}`);
  return Drafts.parse(await r.json()).drafts;
}

// one request per brief, even when a dev render runs the effect twice
const inflight = new Map<string, ReturnType<typeof fetchDrafts>>();
function once(host: string, docId: string, body: { brief: string; pageId: string; page: unknown }) {
  const key = `${docId}\n${body.pageId}\n${body.brief}`;
  let p = inflight.get(key);
  if (!p) {
    p = fetchDrafts(host, docId, body);
    inflight.set(key, p);
    p.finally(() => setTimeout(() => inflight.delete(key), 2000)).catch(() => {});
  }
  return p;
}

function Thumb({ d }: { d: Draft }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawThumbnail(d.scratch, d.page, ref.current, 220);
  }, [d]);
  return <canvas ref={ref} className="mx-auto max-h-32 max-w-full rounded-xs ring-1 ring-a-5" />;
}

export function DraftPicker(p: {
  engine: Engine;
  pageId: string;
  host: string;
  docId: string;
  brief: string;
  onClose: () => void;
}) {
  const { engine, pageId, host, docId, brief, onClose } = p;
  const [list, setList] = useState<Draft[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const page = engine.store.get(pageId);
    if (!page || page.type !== "page") return;
    let live = true;
    once(host, docId, { brief, pageId, page: { w: page.w, h: page.h, bg: page.background } })
      .then((ds) => {
        if (!live) return;
        setList(
          ds.map((d) => {
            const scratch = new Engine();
            const id = scratch.addPage(page.w, page.h, d.background);
            const ops = d.ops.map((o) => (o.parentId === pageId ? { ...o, parentId: id } : o));
            applyOps(scratch, { label: "preview", ops });
            return { ...d, scratch, page: id };
          }),
        );
      })
      .catch((e: Error) => live && setError(explain(e).text));
    return () => {
      live = false;
    };
  }, [engine, pageId, host, docId, brief]);
  const use = (d: Draft) => {
    const ops = [{ op: "update", id: pageId, props: { background: d.background } }, ...d.ops];
    applyOps(engine, { label: `Draft: ${d.label}`, ops }, { origin: LOCAL });
    onClose();
  };
  return (
    <section
      aria-label="Three drafts"
      className="m-3 rounded-md border border-border bg-surface p-2.5"
    >
      <header className="mb-2 flex items-center gap-1">
        <h3 className="min-w-0 flex-1 truncate font-medium text-xs">Three drafts: {brief}</h3>
        <button
          type="button"
          aria-label="Close drafts"
          onClick={onClose}
          className="grid size-6 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          <X {...icon} />
        </button>
      </header>
      {error ? (
        <p role="alert" className="text-danger text-xs">
          {error}
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {list
            ? list.map((d) => (
                <li key={d.label}>
                  <button
                    type="button"
                    aria-label={`Use the ${d.label} draft`}
                    onClick={() => use(d)}
                    className="flex w-full flex-col gap-1.5 rounded-sm bg-canvas p-1.5 text-left ring-1 ring-border transition-shadow hover:ring-fg-subtle focus-visible:outline-2 focus-visible:outline-ring active:ring-selection"
                  >
                    <Thumb d={d} />
                    <span className="truncate text-2xs text-fg-muted">{d.label}</span>
                  </button>
                </li>
              ))
            : SLOTS.map((k) => (
                <li
                  key={k}
                  aria-hidden
                  className="aspect-4/5 animate-pulse rounded-sm bg-surface-hover"
                />
              ))}
        </ul>
      )}
    </section>
  );
}
