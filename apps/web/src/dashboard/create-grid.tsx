"use client";

import { FORMATS, type Format } from "@/lib/presets";
import { FormatArt } from "./format-art";

const READY = FORMATS.filter((f) => f.ready);
const SOON = FORMATS.filter((f) => !f.ready);

export function StartRow({ onCreate }: { onCreate: (f: Format) => void }) {
  return (
    <section aria-labelledby="create" className="mt-12">
      <h2 id="create" className="font-semibold text-sm">
        Start a design
      </h2>
      <ul className="-mx-6 mt-4 flex snap-x scroll-px-6 gap-3 overflow-x-auto px-6 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-6 xl:grid-cols-7">
        {READY.map((f) => (
          <li key={f.id} className="w-36 shrink-0 snap-start sm:w-auto">
            <button
              type="button"
              onClick={() => onCreate(f)}
              className="group block w-full rounded-md text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"
            >
              <span className="block aspect-5/4 overflow-hidden rounded-md border border-border bg-canvas transition-[border-color,box-shadow] duration-(--duration-fast) group-hover:border-border-control group-active:bg-surface-active">
                <FormatArt
                  kind={f.id}
                  className="size-full transition-transform duration-(--duration-slow) ease-(--ease-out) group-hover:-translate-y-0.5 group-hover:scale-104"
                />
              </span>
              <span className="mt-2.5 block truncate font-medium text-sm">{f.label}</span>
              <span className="block text-fg-muted text-xs tabular-nums">
                {f.w ? `${f.w} × ${f.h}` : "Any size"}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ComingRow() {
  return (
    <section aria-label="Coming to Arture" className="mt-12">
      <h2 className="flex items-center gap-2 font-semibold text-sm">
        Coming to Arture
        <span className="font-normal text-fg-subtle text-xs">
          One canvas, one agent, every format
        </span>
      </h2>
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SOON.map((f) => (
          <li
            key={f.id}
            className="flex items-center gap-3 rounded-md border border-border border-dashed p-2 pr-3"
          >
            <span className="h-12 w-16 shrink-0 overflow-hidden rounded-sm bg-canvas">
              <FormatArt kind={f.id} className="size-full" />
            </span>
            <span className="min-w-0">
              <span className="block font-medium text-sm">{f.label}</span>
              <span className="block truncate text-fg-subtle text-xs">{f.note}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
