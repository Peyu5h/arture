"use client";

import { applyOps, Engine } from "@arture/engine";
import type { BrandKit } from "@arture/schema";
import { applyBrand, drawing, getTemplate } from "@arture/templates";
import { Dialog, DialogContent, Input } from "@arture/ui";
import { useEffect, useRef } from "react";
import { BrandFields } from "@/components/brand-fields";
import { measureContext } from "@/editor/design-check";
import { drawThumbnail } from "@/editor/thumbnail";
import { useBrand } from "@/lib/brand-kit";
import { ensureFont } from "@/lib/font-catalogue";
import { images } from "@/lib/images";

// what the brand is shown on
const [TALL, ...WIDE] = ["open-studio", "quarterly-review", "architect-card"] as const;

export function BrandDialog({ onClose }: { onClose: () => void }) {
  const [kit, edit] = useBrand();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        size="lg"
        title="Brand kit"
        description="Your colours, typefaces and logo, for every design you or Arture make."
      >
        {kit && (
          <div className="grid gap-6 sm:grid-cols-[240px_1fr]">
            <div className="space-y-2">
              <Input
                aria-label="Brand name"
                value={kit.name}
                maxLength={60}
                onChange={(e) => edit({ name: e.target.value })}
              />
              <BrandFields kit={kit} edit={edit} />
            </div>
            <Preview kit={kit} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Preview({ kit }: { kit: BrandKit }) {
  return (
    <div className="grid grid-cols-2 items-center gap-3 rounded-md border border-border bg-canvas p-4 max-sm:hidden">
      <Sample slug={TALL} kit={kit} />
      <div className="space-y-3">
        {WIDE.map((slug) => (
          <Sample key={slug} slug={slug} kit={kit} />
        ))}
      </div>
    </div>
  );
}

// a design of the library, drawn by the real engine in their brand
function Sample({ slug, kit }: { slug: string; kit: BrandKit }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { colors, heading, body } = kit;
  useEffect(() => {
    let old = false;
    void (async () => {
      const t = getTemplate(slug)!;
      const engine = new Engine();
      const page = engine.addPage(t.w, t.h, t.background);
      const [draw] = await Promise.all([
        drawing(t),
        ensureFont(heading.family),
        ensureFont(body.family),
      ]);
      draw(engine, page);
      const ops = applyBrand(engine.store, page, colors, heading, body, measureContext());
      applyOps(engine, { label: "Brand", ops });
      await images.ready(engine);
      if (!old && canvas.current) drawThumbnail(engine, page, canvas.current, 480);
    })();
    return () => {
      old = true;
    };
  }, [slug, colors, heading, body]);
  return <canvas ref={canvas} aria-hidden className="w-full ring-1 ring-a-5" />;
}
