import { captionsOf, captionText, clipAt, shown, spokenAt, written } from "@arture/video";
import { useEffect } from "react";
import type { Session } from "../session";
import { lineOf } from "./focus";

const SPOKEN = "caption-spoken";
const FOUND = "caption-found";

const range = (el: HTMLElement, from: number, to: number) => {
  const r = new Range();
  r.setStart(el.firstChild!, from);
  r.setEnd(el.firstChild!, to);
  return r;
};

// marks the word being said in the list as the playhead moves, without drawing the list again
export function useSpoken(session: Session) {
  useEffect(() => {
    if (!CSS.highlights) return;
    const { player } = session;
    let was = "";
    let current = "";
    const mark = () => {
      const clip = clipAt(
        session.cut().tracks.flatMap((t) => (t.kind === "caption" ? t.clips : [])),
        player.frame,
      );
      const words = clip?.type === "caption" ? shown(clip) : [];
      const i = clip ? spokenAt(words, player.frame - clip.start + 0.5) : -1;
      const { text, at } = written(words);
      const key = `${clip?.id} ${i} ${text}`;
      if (key === was) return;
      was = key;
      const el = clip && lineOf(clip.id);
      const place = at[i];
      // while a line is being typed in, its text may not match the words yet
      if (el && place && el.textContent === text)
        CSS.highlights.set(SPOKEN, new Highlight(range(el, ...place)));
      else CSS.highlights.delete(SPOKEN);
      if (!el || clip.id === current) return;
      current = clip.id;
      // following along must not pull the list away from someone writing
      if (!el.closest("ol")?.contains(document.activeElement))
        el.closest("li")!.scrollIntoView({ block: "nearest" });
    };
    // after the list itself has been drawn
    const later = () => {
      was = "";
      requestAnimationFrame(mark);
    };
    later();
    const offs = [player.onFrame(mark), session.subscribe(later)];
    return () => {
      for (const off of offs) off();
      CSS.highlights.delete(SPOKEN);
    };
  }, [session]);
}

// where a search is found, line by line
export function matches(session: Session, find: string) {
  if (!find) return [];
  const wanted = find.toLowerCase();
  return captionsOf(session.tl).flatMap((clip) => {
    const text = captionText(clip).toLowerCase();
    const out: { clip: typeof clip; at: number }[] = [];
    for (let i = text.indexOf(wanted); i >= 0; i = text.indexOf(wanted, i + wanted.length))
      out.push({ clip, at: i });
    return out;
  });
}

export function markFound(found: ReturnType<typeof matches>, long: number) {
  if (!CSS.highlights) return;
  const ranges = found.flatMap(({ clip, at }) => {
    const el = lineOf(clip.id);
    return el?.firstChild && el.textContent.length >= at + long ? [range(el, at, at + long)] : [];
  });
  CSS.highlights.set(FOUND, new Highlight(...ranges));
}
export const unmark = () => CSS.highlights?.delete(FOUND);
