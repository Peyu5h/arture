"use client";

import {
  cn,
  SegmentedControl,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@arture/ui";
import { LayoutGrid, List, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import type { LocalDoc } from "@/lib/local-docs";
import type { Format } from "@/lib/presets";
import { DocCard } from "./doc-card";
import { NewMenu } from "./new-menu";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
type Sort = "edited" | "name" | "size";

export function Recent({
  docs,
  ready,
  filter,
  onFilter,
  onCreate,
}: {
  docs: LocalDoc[];
  ready: boolean;
  filter: "all" | "starred";
  onFilter: (f: "all" | "starred") => void;
  onCreate: (f: Format) => void;
}) {
  const [view, setView] = useState<"grid" | "list">("grid");
  const [sort, setSort] = useState<Sort>("edited");
  const shown = useMemo(() => {
    const list = filter === "starred" ? docs.filter((d) => d.starred) : [...docs];
    if (sort === "name") list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "size") list.sort((a, b) => b.w * b.h - a.w * a.h);
    return list;
  }, [docs, filter, sort]);

  return (
    <section id="recent" aria-labelledby="recent-title" className="mt-12 scroll-mt-16">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="recent-title" className="font-semibold text-sm">
          {filter === "starred" ? "Starred" : "Recent designs"}
        </h2>
        <span className="text-fg-muted text-xs tabular-nums">{ready ? shown.length : ""}</span>
        <div className={cn("ml-auto flex items-center gap-2", docs.length === 0 && "hidden")}>
          <SegmentedControl
            label="Show"
            items={[
              { value: "all", label: "All" },
              { value: "starred", label: "Starred" },
            ]}
            value={filter}
            onChange={onFilter}
          />
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger aria-label="Sort" className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="edited">Last edited</SelectItem>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="size">Largest first</SelectItem>
            </SelectContent>
          </Select>
          <SegmentedControl
            label="View"
            items={[
              { value: "grid", label: "Grid", icon: <LayoutGrid {...icon} /> },
              { value: "list", label: "List", icon: <List {...icon} /> },
            ]}
            value={view}
            onChange={setView}
          />
        </div>
      </div>

      {!ready ? (
        <ul
          aria-busy
          className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <li key={i} className="space-y-2">
              <div className="aspect-4/3 animate-pulse rounded-md bg-surface-hover" />
              <div className="h-3 w-2/3 animate-pulse rounded-xs bg-surface-hover" />
            </li>
          ))}
        </ul>
      ) : shown.length === 0 ? (
        <div className="mt-4 flex flex-col items-center rounded-lg border border-border border-dashed px-6 py-10 text-center">
          <p className="font-medium text-sm">
            {filter === "starred" ? "Nothing starred yet" : "No designs yet"}
          </p>
          <p className="mt-1 max-w-80 text-fg-muted text-xs">
            {filter === "starred"
              ? "Star a design from its menu to keep it here."
              : "Pick a format above or describe what to make. Designs save on this device as you work."}
          </p>
        </div>
      ) : view === "grid" ? (
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((d) => (
            <DocCard key={d.id} doc={d} view="grid" />
          ))}
          {filter === "all" && (
            <li>
              <NewMenu onCreate={onCreate} align="start">
                <button
                  type="button"
                  className="flex aspect-4/3 w-full flex-col items-center justify-center gap-2 rounded-md border border-border-strong border-dashed text-fg-muted text-sm transition-colors duration-(--duration-fast) hover:border-border-control hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 data-[state=open]:bg-surface-hover"
                >
                  <Plus size={16} strokeWidth={1.5} absoluteStrokeWidth />
                  New design
                </button>
              </NewMenu>
            </li>
          )}
        </ul>
      ) : (
        <div className="mt-4 rounded-lg border border-border">
          <div className="flex h-8 items-center gap-3 border-border border-b px-4 text-2xs text-fg-subtle">
            <span className="w-12" />
            <span className="flex-1">Name</span>
            <span className="hidden w-28 sm:block">Size</span>
            <span className="w-28 pr-10 text-right">Edited</span>
          </div>
          <ul className="p-1">
            {shown.map((d) => (
              <DocCard key={d.id} doc={d} view="list" />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
