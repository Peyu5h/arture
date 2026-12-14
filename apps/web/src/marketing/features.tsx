"use client";

import { getTemplate, TEMPLATES, type Template } from "@arture/templates";
import { PlanCard, UserBubble } from "@arture/ui/agent";
import { ArrowUpRight } from "lucide-react";
import { motion, useMotionValue, useSpring } from "motion/react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { TemplateThumb } from "@/components/template-thumb";
import { Shot } from "./bento";
import { Caption, Word } from "./scene";

const thumb = (slug: string) => (
  <TemplateThumb template={getTemplate(slug)!} className="ring-1 ring-a-5" />
);

const FEATURES: { name: string; line: string; tag: string; peek: ReactNode }[] = [
  {
    name: "Canvas",
    line: "Frames, text, shapes and images that stay editable",
    tag: "Live",
    peek: <Shot name="editor" alt="" sizes="340px" />,
  },
  {
    name: "Ask Arture",
    line: "An agent that drafts in real layers and asks before big changes",
    tag: "Preview",
    peek: (
      <div className="flex w-full flex-col gap-3 text-left">
        <UserBubble>A bold poster for our design week</UserBubble>
        <PlanCard
          title="Design week poster"
          steps={["Pick a palette", "Set the headline", "Add dates and button"]}
          done={2}
        />
      </div>
    ),
  },
  {
    name: "Brand kit",
    line: "Your colours and fonts, applied to any design",
    tag: "Live",
    peek: <Shot name="brand" alt="" sizes="240px" className="max-w-56" />,
  },
  {
    name: "Indian scripts",
    line: "Hindi, Tamil, Telugu and six more, on the canvas and in exports",
    tag: "Live",
    peek: thumb("kavi-sammelan"),
  },
  {
    name: "Export",
    line: "PNG, JPG, WebP, SVG and vector PDF up to 4x",
    tag: "Live",
    peek: <Shot name="export" alt="" sizes="280px" className="max-w-64" />,
  },
  {
    name: "Templates",
    line: `${TEMPLATES.length} originals across eleven formats`,
    tag: "Live",
    peek: thumb("form-follows"),
  },
];
const swap = [0.76, 0, 0.24, 1] as const;
// the reels open on the studio work, the rest follow
const LEAD = [
  "form-follows",
  "night-shift",
  "talk-title",
  "new-season-drop",
  "hiring-banner",
  "podcast-episode",
  "version-two",
  "quarterly-review",
];
const REEL = [
  ...LEAD.map((s) => getTemplate(s)!),
  ...TEMPLATES.filter((t) => !LEAD.includes(t.slug)),
];
const half = Math.ceil(REEL.length / 2);

export function FeaturesScene() {
  return (
    <section id="features" aria-label="Features" className="border-border border-t py-28">
      <div className="mx-auto flex max-w-360 flex-wrap items-end justify-between gap-8 px-6 md:px-10">
        <Word text="Features" />
        <Caption n="05" word="Features">
          What you get today in the browser, free and without an account.
        </Caption>
      </div>
      <HoverList />
      <div className="mt-20 grid gap-4">
        <Reel items={REEL.slice(0, half)} />
        <Reel items={REEL.slice(half)} reverse />
      </div>
    </section>
  );
}

// rows reveal a preview that trails the pointer; the strip inside slides to the hovered row
function HoverList() {
  const [active, setActive] = useState<number | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 160, damping: 22, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 160, damping: 22, mass: 0.6 });
  return (
    <div
      className="mx-auto mt-14 max-w-360 px-6 md:px-10"
      onPointerMove={(e) => {
        x.set(e.clientX);
        y.set(e.clientY);
      }}
    >
      <ul className="border-border border-t">
        {FEATURES.map((f, i) => (
          <li key={f.name} className="border-border border-b">
            <Link
              href="/app"
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(null)}
              className="group grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 py-6 focus-visible:outline-2 focus-visible:outline-ring md:grid-cols-[4rem_1fr_1.2fr_6rem_2rem]"
            >
              <span className="font-mono text-2xs text-fg-subtle">05.{i + 1}</span>
              <span className="font-display text-3xl transition-[translate,color] duration-(--duration-slow) ease-(--ease-out) group-hover:translate-x-3 md:text-5xl">
                {f.name}
              </span>
              <span className="hidden text-pretty text-fg-muted md:block">{f.line}</span>
              <span className="hidden font-mono text-2xs text-fg-subtle uppercase tracking-wide md:block">
                {f.tag}
              </span>
              <ArrowUpRight
                size={20}
                strokeWidth={1.5}
                absoluteStrokeWidth
                className="text-fg-subtle transition-[color,rotate] duration-(--duration-base) group-hover:rotate-45 group-hover:text-brand"
              />
            </Link>
          </li>
        ))}
      </ul>
      <motion.div
        aria-hidden
        className="tpl-peek pointer-events-none fixed top-0 left-0 z-(--z-panel) hidden overflow-hidden border border-border bg-canvas md:block"
        style={{ x: sx, y: sy }}
        initial={{ scale: 0 }}
        animate={{ scale: active === null ? 0 : 1 }}
        transition={{ duration: 0.4, ease: active === null ? [0.32, 0, 0.67, 0] : swap }}
      >
        <motion.div
          className="size-full"
          animate={{ y: `${-(active ?? 0) * 100}%` }}
          transition={{ duration: 0.5, ease: swap }}
        >
          {FEATURES.map((f) => (
            <div key={f.name} className="flex size-full items-center justify-center p-6">
              {f.peek}
            </div>
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}

// px per second, so both rows move at the same speed whatever their length
const SPEED = 50;

// endless strip of templates; runs only on screen and stops under the pointer
function Reel({ items, reverse }: { items: Template[]; reverse?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);
  const [secs, setSecs] = useState(60);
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
              className="reel-item group focus-visible:outline-2 focus-visible:outline-ring"
            >
              <TemplateThumb
                template={t}
                className="h-full max-w-none transition-transform duration-(--duration-slow) ease-(--ease-out) group-hover:scale-103"
              />
            </Link>
          )),
        )}
      </div>
    </div>
  );
}
