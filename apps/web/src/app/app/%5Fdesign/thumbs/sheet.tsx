"use client";

import { TEMPLATES } from "@arture/templates";
import { TEMPLATES as VIDEOS } from "@arture/video/library";
import { useEffect, useState } from "react";
import { renderThumb } from "@/components/template-thumb";
import { thumbHash } from "@/components/thumbs";
import { loadCanvasFonts } from "@/lib/font-catalogue";
import { filmOf } from "@/video/panel/template-film";

type Drawn = { slug: string; hash: string; src: string };

// every template drawn by the live renderer, for scripts/thumbs.mjs to save
export function ThumbSheet() {
  const [drawn, setDrawn] = useState<Drawn[]>([]);
  const [videos, setVideos] = useState<{ slug: string; src: string }[]>([]);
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
      const films: { slug: string; src: string }[] = [];
      for (const t of VIDEOS) {
        const canvas = document.createElement("canvas");
        const k = 480 / Math.max(t.w, t.h);
        canvas.width = Math.round(t.w * k);
        canvas.height = Math.round(t.h * k);
        (await filmOf(t, canvas.width))(canvas.getContext("2d")!, t.poster);
        films.push({ slug: t.slug, src: canvas.toDataURL("image/webp", 0.82) });
      }
      setVideos(films);
    })();
  }, []);
  return (
    <div className="p-6" data-thumbs-done={videos.length === VIDEOS.length || undefined}>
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
        {videos.map((d) => (
          <li key={d.slug}>
            {/* biome-ignore lint/performance/noImgElement: engine-rendered data url */}
            <img src={d.src} alt={d.slug} data-video={d.slug} className="h-32" />
          </li>
        ))}
      </ul>
    </div>
  );
}
