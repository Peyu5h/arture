"use client";

import { sourceSize } from "@arture/engine";
import { isCutout, type NodeOf } from "@arture/schema";
import { Spinner } from "@arture/ui/agent";
import { useSyncExternalStore } from "react";
import { DOING, EditButtons } from "./edit-buttons";
import { editImage, isPhoto, photoJobs } from "./edit-image";
import { ratioFor } from "./edit-place";
import { current } from "./viewport";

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

// they work on the photo of a layer in place, each as one undo step
export function PhotoEdits({ n, src }: { n: NodeOf<"image">; src: CanvasImageSource | undefined }) {
  const job = useJob(n.id);
  const page = current.vp?.engine.store.absolute(n.id).page;
  return (
    <EditButtons
      off={job?.state === "busy" || n.locked || !src}
      cut={isCutout(n)}
      suggested={src && page ? ratioFor(n, sourceSize(src), page) : undefined}
      busy={job?.state === "busy" ? job : null}
      done={job?.state === "done" && job.url === n.asset ? job.edit : undefined}
      error={job?.state === "error" ? job.error : undefined}
      start={(edit) => current.vp && void editImage(current.vp.engine, n.id, edit)}
    />
  );
}
