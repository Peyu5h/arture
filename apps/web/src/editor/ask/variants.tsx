"use client";

import { applyAll, Engine, LOCAL } from "@arture/engine";
import { applyPairing, PALETTES, pairingsFor, restyle } from "@arture/templates";
import { Shuffle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as Y from "yjs";
import { ensureFont } from "@/lib/font-catalogue";
import { measureContext } from "../design-check";
import { drawThumbnail } from "../thumbnail";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };

type Variant = { label: string; ops: unknown[]; scratch: Engine };

function pairingsAt(engine: Engine, pageId: string, round: number) {
  const all = pairingsFor(engine.store, pageId);
  return [0, 1, 2, 3].map((i) => all[(round * 3 + i * 5) % all.length]!);
}

// four style directions for the page: a palette and a font pairing each, spread across the
// library and moved on by `round`; built on a throwaway copy so nothing touches the design
function variantsOf(engine: Engine, pageId: string, round: number): Variant[] {
  const update = Y.encodeStateAsUpdate(engine.ydoc);
  return pairingsAt(engine, pageId, round).map((pairing, i) => {
    const palette = PALETTES[(round * 4 + i * 7) % PALETTES.length]!;
    const doc = new Y.Doc();
    Y.applyUpdate(doc, update);
    const scratch = new Engine(doc);
    const colours = restyle(scratch.store, pageId, palette);
    applyAll(scratch, { label: "style", ops: colours });
    const fonts = applyPairing(scratch.store, pageId, pairing, measureContext());
    applyAll(scratch, { label: "fonts", ops: fonts });
    return { label: `${palette.name} · ${pairing.name}`, ops: [...colours, ...fonts], scratch };
  });
}

function Thumb({ v, pageId }: { v: Variant; pageId: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawThumbnail(v.scratch, pageId, ref.current, 220);
  }, [v, pageId]);
  return <canvas ref={ref} className="mx-auto max-h-28 max-w-full rounded-xs ring-1 ring-a-5" />;
}

export function Variants({
  engine,
  pageId,
  onClose,
}: {
  engine: Engine;
  pageId: string;
  onClose: () => void;
}) {
  const [round, setRound] = useState(0);
  const [list, setList] = useState<Variant[]>([]);
  // text is measured to fit, so its typefaces come first
  useEffect(() => {
    let live = true;
    const faces = pairingsAt(engine, pageId, round).flatMap((p) =>
      [p.display, p.text, p.latin ?? []].flat(),
    );
    void Promise.all(faces.map((f) => ensureFont(f.family))).then(
      () => live && setList(variantsOf(engine, pageId, round)),
    );
    return () => {
      live = false;
    };
  }, [engine, pageId, round]);
  const use = (v: Variant) => {
    applyAll(engine, { label: `Style: ${v.label}`, ops: v.ops }, { origin: LOCAL });
    onClose();
  };
  return (
    <section
      aria-label="Try other styles"
      className="rounded-[12px] border border-border bg-surface-raised p-3"
    >
      <header className="mb-2 flex items-center gap-1">
        <h3 className="flex-1 font-medium text-sm">Try other styles</h3>
        <button
          type="button"
          onClick={() => setRound((r) => r + 1)}
          className="flex h-6 items-center gap-1 rounded-sm px-1.5 text-2xs text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          <Shuffle {...icon} /> More styles
        </button>
        <button
          type="button"
          aria-label="Close styles"
          onClick={onClose}
          className="grid size-6 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
        >
          <X {...icon} />
        </button>
      </header>
      <ul className="grid grid-cols-2 gap-2">
        {!list.length &&
          [0, 1, 2, 3].map((i) => (
            <li key={i} aria-hidden className="h-36 animate-pulse rounded-sm bg-surface-hover" />
          ))}
        {list.map((v) => (
          <li key={v.label}>
            <button
              type="button"
              aria-label={`Use ${v.label}`}
              onClick={() => use(v)}
              className="flex w-full flex-col gap-1.5 rounded-sm bg-canvas p-2 text-left ring-1 ring-border transition-shadow hover:ring-fg-subtle focus-visible:outline-2 focus-visible:outline-ring active:ring-selection"
            >
              <Thumb v={v} pageId={pageId} />
              <span className="truncate text-2xs text-fg-muted">{v.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
