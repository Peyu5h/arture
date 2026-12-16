"use client";

import type { Template } from "@arture/templates";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TemplateThumb } from "@/components/template-thumb";

// px per second, so both rows drift at the same slow speed whatever their length
const SPEED = 28;

// endless strip of equal tiles; runs only on screen and stops under the pointer
export function Reel({ items, reverse }: { items: Template[]; reverse?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);
  const [secs, setSecs] = useState(90);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setRun(e?.isIntersecting ?? false));
    const ro = new ResizeObserver(() => {
      const w = track.current?.scrollWidth ?? 0;
      if (w) setSecs(Math.round(w / 2 / SPEED));
    });
    if (ref.current) io.observe(ref.current);
    if (track.current) ro.observe(track.current);
    return () => {
      io.disconnect();
      ro.disconnect();
    };
  }, []);
  return (
    <div ref={ref} className="reel" data-run={run} data-reverse={reverse}>
      <div ref={track} className="reel-track" style={{ animationDuration: `${secs}s` }}>
        {[0, 1].map((copy) =>
          items.map((t) => (
            <Link
              key={`${copy}-${t.slug}`}
              href={`/app?template=${t.slug}`}
              tabIndex={copy ? -1 : undefined}
              aria-hidden={copy ? true : undefined}
              aria-label={copy ? undefined : `Open ${t.title}`}
              className="reel-tile group focus-visible:outline-2 focus-visible:outline-ring"
            >
              <TemplateThumb
                template={t}
                className="max-h-full max-w-full transition-transform duration-(--duration-slow) ease-(--ease-out) group-hover:scale-104"
              />
            </Link>
          )),
        )}
      </div>
    </div>
  );
}
