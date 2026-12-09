"use client";

import { cn } from "@arture/ui";
import { House } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ModeSwitch, PaletteSwitch } from "@/components/theme-switch";
import { localDocs } from "@/lib/local-docs";
import { PRESETS } from "@/lib/presets";
import { Account } from "./account";
import { DocCard } from "./doc-card";

export function Dashboard() {
  const router = useRouter();
  const docs = useSyncExternalStore(localDocs.subscribe, localDocs.list, localDocs.serverList);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const create = (w: number, h: number) => {
    const doc = localDocs.create(w, h);
    router.push(`/app/d/${doc.id}`);
  };

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-bg text-fg md:grid-cols-[240px_1fr]">
      <aside className="hidden flex-col border-border border-r bg-surface md:flex">
        <Link href="/" className="flex h-12 items-center px-4 font-semibold text-sm tracking-tight">
          Arture
        </Link>
        <nav aria-label="Workspace" className="px-2">
          <Link
            href="/app"
            aria-current="page"
            className="flex h-7 items-center gap-2 rounded-sm bg-surface-selected px-2 font-medium text-sm"
          >
            <House size={16} strokeWidth={1.5} absoluteStrokeWidth />
            Home
          </Link>
        </nav>
        <div className="mt-auto space-y-2 border-border border-t p-3">
          <Account />
          <PaletteSwitch themes={["graphite", "paper", "ink"]} />
          <ModeSwitch />
        </div>
      </aside>

      <main className="mx-auto w-full max-w-6xl px-6 py-10">
        <h1 className="font-semibold text-xl">Home</h1>

        <section aria-labelledby="create" className="mt-8">
          <h2 id="create" className="font-medium text-fg-muted text-xs">
            Create a design
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {PRESETS.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => create(p.w, p.h)}
                  className="group flex w-full flex-col items-start gap-3 rounded-md border border-border bg-surface p-3 text-left transition-colors duration-(--duration-fast) hover:border-border-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
                >
                  <span className="grid h-12 w-full place-items-center">
                    <span
                      aria-hidden
                      className="rounded-xs border border-border-strong bg-canvas-page transition-transform duration-(--duration-base) ease-(--ease-out) group-hover:-translate-y-0.5"
                      style={ratio(p.w, p.h, 44)}
                    />
                  </span>
                  <span>
                    <span className="block font-medium text-sm">{p.label}</span>
                    <span className="block text-fg-subtle text-xs tabular-nums">
                      {p.w} × {p.h}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="recent" className="mt-12">
          <h2 id="recent" className="font-medium text-fg-muted text-xs">
            Recent
          </h2>
          {!ready ? (
            <ul aria-busy className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <li key={i} className="space-y-2">
                  <div className="aspect-4/3 animate-pulse rounded-md bg-surface-hover" />
                  <div className="h-3 w-2/3 animate-pulse rounded-xs bg-surface-hover" />
                </li>
              ))}
            </ul>
          ) : docs.length === 0 ? (
            <div className="mt-3 rounded-md border border-border border-dashed px-6 py-12 text-center">
              <p className="text-sm">No designs yet</p>
              <p className="mt-1 text-fg-muted text-xs">
                Pick a size above. Designs are saved on this device for now.
              </p>
              <button
                type="button"
                onClick={() => create(1080, 1080)}
                className={cn(
                  "mt-4 inline-flex h-8 items-center rounded-sm bg-accent px-3 font-medium text-accent-fg text-sm transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
                )}
              >
                New square design
              </button>
            </div>
          ) : (
            <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {docs.map((d) => (
                <DocCard key={d.id} doc={d} />
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

function ratio(w: number, h: number, max: number) {
  const s = max / Math.max(w, h);
  return { width: Math.round(w * s), height: Math.round(h * s) };
}
