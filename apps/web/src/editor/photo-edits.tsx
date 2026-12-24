"use client";

import { sourceSize } from "@arture/engine";
import { isCutout, type NodeOf, PHOTO_RATIOS, type PhotoEdit } from "@arture/schema";
import { Button, cn, Input } from "@arture/ui";
import { Spinner } from "@arture/ui/agent";
import { useEffect, useState, useSyncExternalStore } from "react";
import { editImage, isPhoto, photoJobs } from "./edit-image";
import { ratioFor } from "./edit-place";
import { current } from "./viewport";

type Kind = PhotoEdit["edit"];
const DOING: Record<Kind, string> = {
  cutout: "Removing the background",
  erase: "Erasing",
  expand: "Painting in new edges",
  enhance: "Enhancing",
};
const DID: Record<Kind, string> = {
  cutout: "Background removed.",
  erase: "Erased.",
  expand: "Photo expanded.",
  enhance: "Photo enhanced.",
};

// the edit people reach for most, on the bar by the photo itself. if it fails, onFail brings up
// the settings, where the reason stands
export function CutoutButton({
  n,
  className,
  onFail,
}: {
  n: NodeOf<"image">;
  className: string;
  onFail: () => void;
}) {
  const job = useJob(n.id);
  if (job?.state === "busy")
    return (
      <span className="flex h-7 shrink-0 items-center gap-2 pr-1 pl-2 text-fg-muted text-xs">
        <Spinner className="size-3.5" />
        <span role="status">{DOING[job.edit]}</span>
        <button type="button" onClick={job.stop} className={className}>
          Stop
        </button>
      </span>
    );
  if (isCutout(n) || !isPhoto(n)) return null;
  const cut = async () => {
    if (!current.vp) return;
    const r = await editImage(current.vp.engine, n.id, { edit: "cutout" });
    if (!r.ok && photoJobs.get(n.id)?.state === "error") onFail();
  };
  return (
    <button type="button" disabled={n.locked} onClick={() => void cut()} className={className}>
      Remove background
    </button>
  );
}

const useJob = (id: string) =>
  useSyncExternalStore(
    photoJobs.subscribe,
    () => photoJobs.get(id),
    () => undefined,
  );

function Seconds() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return <span className="tabular-nums">{n} s</span>;
}

// the four edits of the photo itself; each lands on the canvas in place as one undo step
export function PhotoEdits({ n, src }: { n: NodeOf<"image">; src: CanvasImageSource | undefined }) {
  const job = useJob(n.id);
  const [open, setOpen] = useState<"erase" | "expand" | null>(null);
  const [what, setWhat] = useState("");
  const busy = job?.state === "busy";
  const off = busy || n.locked || !src;
  const start = (edit: PhotoEdit) => {
    if (!current.vp) return;
    setOpen(null);
    void editImage(current.vp.engine, n.id, edit);
  };
  const page = current.vp?.engine.store.absolute(n.id).page;
  const suggested = src && page ? ratioFor(n, sourceSize(src), page) : undefined;
  const toggle = (which: "erase" | "expand") => setOpen((o) => (o === which ? null : which));

  return (
    <div className="space-y-1.5 border-border border-b pb-3">
      <Button
        className="w-full text-xs"
        disabled={off || isCutout(n)}
        onClick={() => start({ edit: "cutout" })}
      >
        Remove background
      </Button>
      <div className="grid grid-cols-3 gap-1.5">
        <Button
          className="px-0 text-xs"
          disabled={off}
          aria-expanded={open === "erase"}
          onClick={() => toggle("erase")}
        >
          Erase
        </Button>
        <Button
          className="px-0 text-xs"
          disabled={off || isCutout(n)}
          aria-expanded={open === "expand"}
          onClick={() => toggle("expand")}
        >
          Expand
        </Button>
        <Button className="px-0 text-xs" disabled={off} onClick={() => start({ edit: "enhance" })}>
          Enhance
        </Button>
      </div>
      {open === "erase" && !busy && (
        <form
          className="flex gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            if (what.trim()) start({ edit: "erase", what });
          }}
        >
          <Input
            autoFocus
            aria-label="What to erase"
            placeholder="Name it, such as red cup"
            maxLength={60}
            value={what}
            onChange={(e) => setWhat(e.target.value)}
            className="h-7 text-xs"
          />
          <Button type="submit" className="text-xs" disabled={!what.trim()}>
            Erase it
          </Button>
        </form>
      )}
      {open === "expand" && !busy && (
        <fieldset>
          <legend className="pb-1 text-fg-muted text-xs">
            New shape{suggested && `, ${suggested} fits best here`}
          </legend>
          <div className="grid grid-cols-6 gap-1">
            {PHOTO_RATIOS.map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => start({ edit: "expand", ratio })}
                className={cn(
                  "h-7 rounded-sm border border-border text-xs tabular-nums hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active",
                  ratio === suggested && "border-border-control",
                )}
              >
                {ratio}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {job?.state === "busy" && (
        <div className="flex items-center justify-between gap-2 text-fg-muted text-xs">
          <p>
            <span role="status">{DOING[job.edit]}</span>, <Seconds /> of about 20
          </p>
          <button
            type="button"
            onClick={job.stop}
            className="rounded-xs px-1 hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active"
          >
            Stop
          </button>
        </div>
      )}
      {!open && job?.state === "done" && job.url === n.asset && (
        <p role="status" className="text-fg-muted text-xs">
          {DID[job.edit]}
        </p>
      )}
      {!open && job?.state === "error" && (
        <p role="alert" className="text-danger-text text-xs">
          {job.error}
        </p>
      )}
    </div>
  );
}
