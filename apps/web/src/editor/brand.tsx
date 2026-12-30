"use client";

import type { Engine } from "@arture/engine";
import { applyBrand } from "@arture/templates";
import { Button } from "@arture/ui";
import { BrandFields } from "@/components/brand-fields";
import { useBrand } from "@/lib/brand-kit";
import { ensureFont } from "@/lib/font-catalogue";
import { measureContext } from "./design-check";
import type { Viewport } from "./viewport";

// the user's brand, kept in this browser; apply is one undo step
export function Brand({ engine, pageId, vp }: { engine: Engine; pageId: string; vp: Viewport }) {
  const [kit, edit] = useBrand();
  if (!kit) return null;
  return (
    <div className="space-y-2">
      <BrandFields kit={kit} edit={edit} />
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
