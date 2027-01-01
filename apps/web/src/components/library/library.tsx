"use client";

import type { Kind, Starter } from "@arture/templates/starters";
import { cn, Dialog, DialogClose, DialogContent, toast } from "@arture/ui";
import { X } from "lucide-react";
import { useState } from "react";
import { SearchField } from "@/components/frame/search-field";
import { useLibrary } from "./use-library";

// videos have theirs from before, beside their own pictures
export const pictureOf = ({ kind, id }: Pick<Starter, "kind" | "id">) =>
  kind === "video" ? `/assets/videos/${id}.webp` : `/starters/${kind}/${id}.webp`;
// these have any shape, so they are shown whole
const WHOLE = "aspect-square bg-surface-hover object-contain";
const SHAPE: Record<Kind, string> = {
  doc: "aspect-3/4 bg-white object-cover object-top",
  pdf: "aspect-3/4 bg-surface-hover object-contain",
  resume: "aspect-[210/297] bg-white object-cover object-top",
  sheet: "aspect-16/10 bg-white object-cover object-top",
  photo: WHOLE,
  video: WHOLE,
};
const HINT: Record<Kind, string> = {
  doc: "Say what you need, such as: tell my team what happened this week",
  sheet: "Say what you need, such as: see where my money goes",
  photo: "Say what you need, such as: a picture for a shop sale",
  pdf: "Say what you need, such as: let a tenant sign something",
  video: "Say what you need, such as: show off a new product",
  resume: "Say what you do, such as: I look after patients",
};

// every file to begin from, found by what somebody wants to do
export default function Library({
  kind,
  open,
  onOpenChange,
  onPick,
}: {
  kind: Kind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (s: Starter) => unknown;
}) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string>();
  const list = useLibrary(query, kind, group);
  const close = list?.found.slice(list.sure) ?? [];
  const sure = list?.found.slice(0, list.sure) ?? [];
  const pick = async (s: Starter) => {
    onOpenChange(false);
    try {
      await onPick(s);
    } catch {
      toast.error("That template did not open", {
        description: "Look at the connection and try again.",
      });
    }
  };
  const grid = (all: readonly Starter[]) => (
    <ul
      className={cn(
        "grid gap-x-4 gap-y-5",
        kind === "sheet"
          ? "grid-cols-[repeat(auto-fill,minmax(200px,1fr))]"
          : "grid-cols-[repeat(auto-fill,minmax(140px,1fr))]",
      )}
    >
      {all.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            onClick={() => pick(s)}
            className="group block w-full rounded-sm text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4"
          >
            {/* biome-ignore lint/performance/noImgElement: small picture made by scripts/starters */}
            <img
              src={pictureOf(s)}
              alt=""
              loading="lazy"
              className={cn(
                "w-full rounded-xs ring-1 ring-border transition-shadow duration-(--duration-fast) group-hover:ring-2 group-hover:ring-fg",
                SHAPE[kind],
              )}
            />
            <span className="mt-2 block truncate font-medium text-sm">{s.title}</span>
            <span className="block truncate text-fg-muted text-xs">{s.note}</span>
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Templates"
        className="h-[min(44rem,88dvh)] max-w-232 gap-3 overflow-hidden pb-0"
      >
        <DialogClose
          aria-label="Close"
          className="absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-sm text-fg-muted hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X size={16} strokeWidth={1.5} aria-hidden />
        </DialogClose>
        <div className="space-y-2.5">
          <SearchField
            label="Search templates"
            placeholder={HINT[kind]}
            className="static bg-transparent p-0"
            value={query}
            onChange={setQuery}
          />
          <fieldset
            aria-label="Shelves"
            className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none]"
          >
            {[undefined, ...(list?.groups ?? [])].map((g) => (
              <button
                key={g ?? "all"}
                type="button"
                aria-pressed={group === g}
                onClick={() => setGroup(g)}
                className={cn(
                  "h-7 shrink-0 rounded-sm px-2.5 text-xs transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
                  group === g
                    ? "bg-fg text-bg"
                    : "text-fg-muted hover:bg-surface-hover hover:text-fg",
                )}
              >
                {g ?? "All"}
              </button>
            ))}
          </fieldset>
        </div>
        <div
          className="-mx-4 min-h-0 flex-1 overflow-y-auto border-border border-t p-4"
          aria-busy={!list}
        >
          {sure.length > 0 && grid(sure)}
          {close.length > 0 && (
            <>
              <h3 className={cn("mb-3 text-fg-muted text-xs", sure.length > 0 && "mt-7")}>
                Close to it
              </h3>
              {grid(close)}
            </>
          )}
          {list && !list.found.length && (
            <p className="py-16 text-center text-fg-muted text-sm">
              Nothing fits that. Try what it is for, in other words.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
