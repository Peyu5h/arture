"use client";

import { TEMPLATES, type Template } from "@arture/templates";
import { TemplateThumb } from "@/components/template-thumb";

const LABEL: Record<Template["format"], string> = {
  square: "Post",
  portrait: "Portrait",
  story: "Story",
  slides: "Slide",
  a4: "A4",
  banner: "Banner",
};

export function TemplatesRow({ onUse }: { onUse: (t: Template) => void }) {
  return (
    <section id="templates" aria-labelledby="templates-h" className="mt-12 scroll-mt-16">
      <h2 id="templates-h" className="flex items-baseline gap-2 font-semibold text-sm">
        Templates
        <span className="font-normal text-fg-subtle text-xs">
          Fully editable, every layer stays yours
        </span>
      </h2>
      <ul className="-mx-6 mt-4 flex snap-x scroll-px-6 gap-3 overflow-x-auto px-6 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5">
        {TEMPLATES.map((t) => (
          <li key={t.slug} className="w-40 shrink-0 snap-start sm:w-auto">
            <button
              type="button"
              onClick={() => onUse(t)}
              className="group block w-full rounded-md text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"
            >
              <span className="flex aspect-4/5 items-center justify-center overflow-hidden rounded-md border border-border bg-canvas p-4 transition-colors duration-(--duration-fast) group-hover:border-border-control group-active:bg-surface-active">
                <TemplateThumb
                  template={t}
                  className="ring-1 ring-a-5 transition-transform duration-(--duration-slow) ease-(--ease-out) group-hover:scale-103"
                />
              </span>
              <span className="mt-2.5 block truncate font-medium text-sm">{t.title}</span>
              <span className="block text-fg-muted text-xs tabular-nums">
                {LABEL[t.format]} · {t.w} × {t.h}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
