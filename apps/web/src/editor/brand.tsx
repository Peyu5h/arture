"use client";

import type { Engine } from "@arture/engine";
import type { BrandKit } from "@arture/schema";
import { applyBrand } from "@arture/templates";
import { Button } from "@arture/ui";
import { Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DEFAULT_BRAND, loadBrand, saveBrand } from "@/lib/brand-kit";
import { ensureFont } from "@/lib/font-catalogue";
import { measureContext } from "./design-check";
import { FontPicker } from "./font-picker";
import type { Viewport } from "./viewport";

// the user's colours and two faces, kept in this browser; apply is one undo step
export function Brand({ engine, pageId, vp }: { engine: Engine; pageId: string; vp: Viewport }) {
  const [kit, setKit] = useState<BrandKit>();
  useEffect(() => setKit(loadBrand() ?? DEFAULT_BRAND), []);
  // colour inputs fire while dragging, so the write waits for a pause
  useEffect(() => {
    if (!kit) return;
    const t = setTimeout(() => saveBrand(kit), 300);
    return () => clearTimeout(t);
  }, [kit]);
  if (!kit) return null;
  const edit = setKit;
  const setColor = (i: number, c: string) =>
    edit({ ...kit, colors: kit.colors.map((x, j) => (j === i ? c : x)) });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {kit.colors.map((c, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: colours are positional slots
          <div key={i} className="group relative">
            <label
              className="block size-7 rounded-sm border border-border-strong hover:border-border-control focus-within:ring-1 focus-within:ring-ring"
              style={{ background: c }}
            >
              <input
                type="color"
                value={c}
                onChange={(e) => setColor(i, e.target.value)}
                aria-label={`Brand colour ${i + 1}`}
                className="absolute inset-0 size-full cursor-default opacity-0"
              />
            </label>
            {kit.colors.length > 1 && (
              <button
                type="button"
                aria-label={`Remove brand colour ${i + 1}`}
                onClick={() => edit({ ...kit, colors: kit.colors.filter((_, j) => j !== i) })}
                className="absolute -top-1.5 -right-1.5 hidden size-4 items-center justify-center rounded-full border border-border-strong bg-surface text-fg-muted group-focus-within:flex group-hover:flex hover:text-fg focus-visible:flex focus-visible:outline-2 focus-visible:outline-ring"
              >
                <X size={10} strokeWidth={1.5} />
              </button>
            )}
          </div>
        ))}
        {kit.colors.length < 5 && (
          <button
            type="button"
            aria-label="Add brand colour"
            onClick={() => edit({ ...kit, colors: [...kit.colors, "#e5482a"] })}
            className="flex size-7 items-center justify-center rounded-sm border border-border-strong border-dashed text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:scale-95"
          >
            <Plus size={13} strokeWidth={1.5} />
          </button>
        )}
      </div>
      <Row label="Headings">
        <FontPicker
          label="Heading font"
          value={kit.heading.family}
          onPick={(f) => edit({ ...kit, heading: f })}
        />
      </Row>
      <Row label="Body">
        <FontPicker
          label="Body font"
          value={kit.body.family}
          onPick={(f) => edit({ ...kit, body: f })}
        />
      </Row>
      <Button
        size="sm"
        variant="secondary"
        className="w-full"
        onClick={async () => {
          await Promise.all([ensureFont(kit.heading.family), ensureFont(kit.body.family)]);
          vp.apply(
            "Apply brand",
            applyBrand(engine.store, pageId, kit.colors, kit.heading, kit.body, measureContext()),
          );
        }}
      >
        Apply brand
      </Button>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex h-7 items-center justify-between gap-2">
      <span className="text-fg-muted text-xs">{label}</span>
      {children}
    </div>
  );
}
