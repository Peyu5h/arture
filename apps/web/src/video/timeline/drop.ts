import { type Clip, clipAt, isFootage, NEW_TRACK } from "@arture/video";
import { useRef } from "react";
import { addFiles, type Drop } from "../add-media";
import { carry } from "../panel/carry";
import type { Session } from "../session";
import { cutOf } from "../transitions";
import { type Landing, landing } from "./gestures";
import type { TimelineView } from "./view";

const NOTHING: ReadonlySet<string> = new Set();
// room for a dropped file whose length is not known until it has been read
const GUESS = 5;

// what comes out of a panel, or files from the computer, shown where they would land
export function useDrop(session: Session, view: TimelineView) {
  const at = useRef<Landing | Clip | null>(null);
  const clear = () => {
    at.current = null;
    session.show(null);
  };
  return {
    onDragOver(e: React.DragEvent) {
      const thing = carry.now;
      if (!thing && !e.dataTransfer.types.includes("Files")) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      if (thing?.onCut) {
        const clip = cutUnder(session, view, e);
        at.current = clip;
        session.show(clip && { insert: { trackId: clip.trackId, at: clip.start } });
        return;
      }
      if (thing?.onClip) {
        const clip = clipUnder(session, view, e);
        at.current = clip;
        session.show(clip && { ghost: clip });
        return;
      }
      const dur = thing?.dur ?? GUESS * session.tl.store.project.fps;
      const kind = thing?.kind ?? "visual";
      const l = landing(session, view, {
        kind,
        dur,
        start: view.frameAt(e.clientX),
        at: e,
        skip: NOTHING,
        free: false,
      });
      at.current = l;
      session.show({
        ...(l.trackId === NEW_TRACK && { newTrack: kind }),
        ...(l.insert
          ? { insert: { trackId: l.trackId, at: l.start } }
          : { ghost: { trackId: l.trackId, start: l.start, dur } }),
        ...(l.guide !== undefined && { guide: l.guide }),
      });
    },
    onDragLeave(e: React.DragEvent) {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) clear();
    },
    onDrop(e: React.DragEvent) {
      const l = at.current;
      const thing = carry.now;
      const files = [...e.dataTransfer.files];
      e.preventDefault();
      e.stopPropagation();
      clear();
      if (!l) return;
      if ("id" in l) return (thing?.onCut ?? thing?.onClip)?.(l);
      if (!thing) return void (files.length && addFiles(session, files, { start: l.start }));
      const where: Drop = { start: l.start, insert: l.insert };
      thing.drop(
        l.trackId === NEW_TRACK
          ? { ...where, newTrack: thing.kind }
          : { ...where, trackId: l.trackId },
      );
    },
  };
}

const rowUnder = (view: TimelineView, e: React.DragEvent) =>
  view.rows().find((r) => {
    const b = r.getBoundingClientRect();
    return e.clientY >= b.top && e.clientY < b.bottom;
  });

// the picture the pointer is on
function clipUnder(session: Session, view: TimelineView, e: React.DragEvent) {
  const row = rowUnder(view, e)?.dataset.track;
  const clip = row && clipAt(session.tl.store.clips(row), view.frameAt(e.clientX));
  return clip && isFootage(clip) ? clip : null;
}

// the cut nearest to the pointer, in the row it is over if there is one there
function cutUnder(session: Session, view: TimelineView, e: React.DragEvent) {
  const frame = view.frameAt(e.clientX);
  const row = rowUnder(view, e);
  const cuts = [...session.tl.store.allClips()]
    .filter((c) => cutOf(session, c))
    .sort((a, b) => Math.abs(a.start - frame) - Math.abs(b.start - frame));
  return cuts.find((c) => c.trackId === row?.dataset.track) ?? cuts[0] ?? null;
}
