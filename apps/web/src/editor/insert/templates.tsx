"use client";

import { TEMPLATES } from "@arture/templates";
import Link from "next/link";
import { cardOf } from "@/components/cards";
import { TemplateThumb } from "@/components/template-thumb";

// a template starts a new design, so the current one is never overwritten
export function TemplateGrid() {
  return (
    <div className="p-3">
      <p className="pb-2 text-fg-subtle text-xs">
        Opens as a new design. Every layer stays editable.
      </p>
      <ul className="grid grid-cols-2 gap-2">
        {TEMPLATES.map((t) => (
          <li key={t.slug}>
            <Link
              href={`/app?template=${t.slug}`}
              className="group block rounded-sm focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
            >
              <span className="flex aspect-4/5 items-center justify-center overflow-hidden rounded-sm border border-border bg-canvas p-2 transition-colors duration-(--duration-fast) group-hover:border-border-control group-active:bg-surface-active">
                <TemplateThumb card={cardOf(t)} className="ring-1 ring-a-5" />
              </span>
              <span className="mt-1 block truncate text-fg-muted text-xs group-hover:text-fg">
                {t.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
