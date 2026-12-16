import { PAIRINGS, PALETTES } from "@arture/templates";
import { cn } from "@arture/ui";
import Image from "next/image";
import type { ReactNode } from "react";
import { Reveal } from "./reveal";
import { Caption, Word } from "./scene";

// crops of the running editor from `pnpm --filter @arture/web shots:landing`; [width, height] at 2x
const SHOTS = {
  editor: [2880, 1800],
  layers: [526, 652],
  brand: [528, 728],
  export: [576, 512],
  palette: [1120, 536],
} as const;

export function Shot({
  name,
  alt,
  sizes,
  className,
}: {
  name: keyof typeof SHOTS;
  alt: string;
  sizes: string;
  className?: string;
}) {
  const [w, h] = SHOTS[name];
  const img = "h-auto w-full rounded-sm ring-1 ring-a-5";
  return (
    <div className={cn("relative w-full overflow-hidden", className)}>
      {(["light", "dark"] as const).map((m) => (
        <Image
          key={m}
          src={`/landing/craft/${name}-${m}.webp`}
          alt={m === "light" ? alt : ""}
          aria-hidden={m === "dark" || undefined}
          width={w / 2}
          height={h / 2}
          sizes={sizes}
          className={cn(img, m === "light" ? "dark:hidden" : "hidden dark:block")}
        />
      ))}
    </div>
  );
}

function Cell({
  title,
  children,
  shot,
  to,
  className,
}: {
  title: string;
  children: ReactNode;
  shot: ReactNode;
  to?: [number, number];
  className?: string;
}) {
  return (
    <article
      className={cn(
        "flex flex-col gap-5 overflow-hidden border-border bg-bg p-6 md:p-8",
        className,
      )}
    >
      <div className="max-w-sm">
        <h3 className="font-display text-2xl text-fg">{title}</h3>
        <p className="mt-1.5 text-pretty text-fg-muted text-sm leading-relaxed">{children}</p>
      </div>
      <div className="flex flex-1 items-center">
        <Reveal to={to}>{shot}</Reveal>
      </div>
    </article>
  );
}

export function BentoScene() {
  return (
    <section id="craft" aria-label="Craft" className="border-border border-t py-28">
      <div className="mx-auto flex max-w-360 flex-wrap items-end justify-between gap-8 px-6 md:px-10">
        <Word text="Craft" />
        <Caption n="04" word="Craft" tag="Shipped">
          The editor as it is today, captured from the running app. No mockups.
        </Caption>
      </div>
      <div className="mx-auto mt-14 grid max-w-360 gap-px border-border border-y bg-border md:grid-cols-12 md:border-x">
        <Cell
          title="A real canvas"
          to={[40, 56]}
          className="md:col-span-8"
          shot={
            <Shot
              name="editor"
              alt="The Arture editor with a new season poster, a layer selected"
              sizes="(min-width: 768px) 60vw, 100vw"
            />
          }
        >
          Type, shapes and images you can select, move and restyle. Every change undoes in one step,
          and your work saves on the device as you go.
        </Cell>
        <Cell
          title="Layers that make sense"
          to={[58, 44]}
          className="md:col-span-4"
          shot={
            <Shot
              name="layers"
              alt="The layers panel with a group open and a row hovered"
              sizes="(min-width: 768px) 30vw, 100vw"
              className="mx-auto max-w-72"
            />
          }
        >
          Rows name themselves from their text, groups fold away, and hovering a row finds it on the
          canvas.
        </Cell>
        <Cell
          title="Your brand, applied"
          to={[55, 40]}
          className="md:col-span-4"
          shot={
            <Shot
              name="brand"
              alt="Brand colours, heading and body fonts, and the palette grid"
              sizes="(min-width: 768px) 30vw, 100vw"
              className="mx-auto max-w-64"
            />
          }
        >
          Save your colours and fonts once and apply them to any design. {PALETTES.length} palettes
          and {PAIRINGS.length} font pairings, with Hindi, Tamil and other scripts kept in their own
          type.
        </Cell>
        <Cell
          title="Export for print and post"
          to={[62, 86]}
          className="md:col-span-4"
          shot={
            <Shot
              name="export"
              alt="Export options: PNG, JPG, WebP, SVG and PDF at up to 4x"
              sizes="(min-width: 768px) 30vw, 100vw"
              className="mx-auto max-w-72"
            />
          }
        >
          PNG, JPG, WebP, SVG and vector PDF up to 4x, with Indian-language text that stays
          searchable in the PDF.
        </Cell>
        <Cell
          title="Every action, one keystroke"
          to={[40, 40]}
          className="md:col-span-4"
          shot={
            <Shot
              name="palette"
              alt="The command palette filtered to align actions, each with its shortcut"
              sizes="(min-width: 768px) 30vw, 100vw"
            />
          }
        >
          Press Ctrl K or ⌘K to search every command, with its shortcut beside it.
        </Cell>
      </div>
    </section>
  );
}
