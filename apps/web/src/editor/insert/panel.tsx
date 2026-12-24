"use client";

import type { Engine } from "@arture/engine";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Viewport } from "../viewport";
import { Browse } from "./browse";
import { type Lib, loadLibrary } from "./library";
import { PhotosTab } from "./photos";
import { place } from "./place";
import { TemplateGrid } from "./templates";
import { type TextPreset, TextPresets, textOps } from "./text-presets";
import { UploadsTab } from "./uploads";

export type Tab = "templates" | "elements" | "text" | "uploads" | "photos" | "icons" | "stickers";

const TITLE: Record<Tab, string> = {
  templates: "Templates",
  elements: "Elements",
  uploads: "Uploads",
  photos: "Photos",
  icons: "Icons",
  stickers: "Stickers",
  text: "Text",
};
export function InsertPanel({
  tab,
  engine,
  pageId,
  vp,
  onClose,
}: {
  tab: Tab;
  engine: Engine;
  pageId: string;
  vp: Viewport;
  onClose: () => void;
}) {
  const [lib, setLib] = useState<Lib | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    loadLibrary().then(setLib, () => setFailed(true));
  }, []);

  const addText = (p: TextPreset) => {
    const page = engine.store.get(pageId)!;
    const c = vp.toWorld();
    const r = vp.apply(`Add ${p.label.toLowerCase()}`, textOps(p, pageId, c.x, c.y, page.w / 1080));
    const id = r.ids.tmp_1;
    if (id) engine.select([id]);
  };

  return (
    <section aria-label="Insert" className="flex h-full min-h-0 flex-col">
      <header className="flex h-10 shrink-0 items-center justify-between border-border border-b px-3">
        <h2 className="font-medium text-sm">{TITLE[tab]}</h2>
        <button
          type="button"
          aria-label="Close panel"
          onClick={onClose}
          className="grid size-6 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X size={14} strokeWidth={1.5} />
        </button>
      </header>
      {tab === "templates" ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <TemplateGrid />
        </div>
      ) : tab === "uploads" ? (
        <UploadsTab vp={vp} engine={engine} pageId={pageId} />
      ) : tab === "photos" ? (
        <PhotosTab vp={vp} engine={engine} pageId={pageId} />
      ) : tab === "text" ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <TextPresets onPick={addText} />
        </div>
      ) : failed ? (
        <p role="alert" className="p-4 text-fg-muted text-xs">
          The asset library did not load. Check your connection and reopen the panel.
        </p>
      ) : (
        <Browse key={tab} tab={tab} lib={lib} onPick={(e) => void place(vp, engine, pageId, e)} />
      )}
    </section>
  );
}
