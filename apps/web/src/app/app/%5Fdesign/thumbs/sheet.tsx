"use client";

import { TEMPLATES } from "@arture/templates";
import { useEffect, useState } from "react";
import { renderThumb } from "@/components/template-thumb";
import { thumbHash } from "@/components/thumbs";
import { loadCanvasFonts } from "@/lib/font-catalogue";

type Drawn = { slug: string; hash: string; src: string };

// every template drawn by the live renderer, for scripts/thumbs.mjs to save
export function ThumbSheet() {
  const [drawn, setDrawn] = useState<Drawn[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void (async () => {
      if (!(await loadCanvasFonts())) return setError("Fonts did not load.");
      const out: Drawn[] = [];
      for (const t of TEMPLATES) {
        const src = await renderThumb(t.slug);
        if (!src) return setError(`Could not draw ${t.slug}.`);
        out.push({ slug: t.slug, hash: thumbHash(t), src });
        setDrawn([...out]);
      }
    })();
  }, []);
  return (
    <div className="p-6" data-thumbs-done={drawn.length === TEMPLATES.length || undefined}>
      <h1 className="font-medium text-sm">
        Thumbnails {drawn.length} of {TEMPLATES.length}
      </h1>
      {error && (
        <p role="alert" data-thumb-error className="mt-2 text-danger text-xs">
          {error}
        </p>
      )}
      <ul className="mt-4 flex flex-wrap gap-2">
        {drawn.map((d) => (
          <li key={d.slug}>
            {/* biome-ignore lint/performance/noImgElement: engine-rendered data url */}
            <img src={d.src} alt={d.slug} data-slug={d.slug} data-hash={d.hash} className="h-32" />
          </li>
        ))}
      </ul>
    </div>
  );
}
