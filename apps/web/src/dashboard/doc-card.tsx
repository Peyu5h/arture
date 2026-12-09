"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTrigger,
  Tooltip,
  toast,
} from "@arture/ui";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { type LocalDoc, localDocs } from "@/lib/local-docs";

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export function DocCard({ doc }: { doc: LocalDoc }) {
  const thumb = localDocs.thumb(doc.id);
  return (
    <li className="group relative">
      <Link
        href={`/app/d/${doc.id}`}
        className="block rounded-md focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
      >
        <div className="relative aspect-4/3 overflow-hidden rounded-md border border-border bg-canvas transition-colors duration-(--duration-fast) group-hover:border-border-strong">
          {thumb ? (
            // biome-ignore lint/performance/noImgElement: local data url thumbnail
            <img
              src={thumb}
              alt=""
              width={doc.w}
              height={doc.h}
              className="absolute inset-4 size-[calc(100%-2rem)] object-contain"
            />
          ) : (
            <div className="absolute inset-4 flex items-center justify-center">
              <div
                className="max-h-full max-w-full bg-canvas-page"
                style={{
                  aspectRatio: `${doc.w} / ${doc.h}`,
                  [doc.w >= doc.h ? "width" : "height"]: "100%",
                }}
              />
            </div>
          )}
        </div>
        <p className="mt-2 truncate font-medium text-sm">{doc.title}</p>
        <p className="text-fg-subtle text-xs tabular-nums">
          {doc.w} × {doc.h} · {ago(doc.updatedAt)}
        </p>
      </Link>
      <Dialog>
        <Tooltip label="Delete">
          <DialogTrigger asChild>
            <Button
              variant="secondary"
              size="icon"
              aria-label={`Delete ${doc.title}`}
              className="absolute top-2 right-2 opacity-0 transition-opacity duration-(--duration-fast) focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100"
            >
              <Trash2 size={14} strokeWidth={1.5} absoluteStrokeWidth />
            </Button>
          </DialogTrigger>
        </Tooltip>
        <DialogContent
          title={`Delete "${doc.title}"?`}
          description="It is removed from this device. This cannot be undone."
        >
          <DialogFooter>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button
                variant="danger"
                onClick={() => {
                  localDocs.remove(doc.id);
                  toast.success(`Deleted "${doc.title}"`);
                }}
              >
                Delete
              </Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}

function ago(t: number) {
  const s = (t - Date.now()) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, size] of units)
    if (Math.abs(s) >= size) return rtf.format(Math.round(s / size), unit);
  return "just now";
}
