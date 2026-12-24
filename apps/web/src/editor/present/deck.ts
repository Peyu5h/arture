import type { Engine } from "@arture/engine";
import type { NodeOf } from "@arture/schema";

export type Slide = NodeOf<"page">;
export const slidesOf = (engine: Engine) => engine.store.pages() as Slide[];

type Part = Pick<Slide, "id" | "skipped">;

// what the audience sees; with every slide hidden there is nothing to hide behind
export function shown<T extends Part>(slides: readonly T[]) {
  const s = slides.filter((x) => !x.skipped);
  return s.length ? s : [...slides];
}

// the next shown slide on that side of any slide, a hidden one too; null at the ends
export function step(slides: readonly Part[], at: string, by: 1 | -1) {
  const i = slides.findIndex((s) => s.id === at);
  const seen = shown(slides);
  const rest = by > 0 ? slides.slice(i + 1) : slides.slice(0, Math.max(0, i)).reverse();
  return rest.find((s) => seen.includes(s))?.id ?? null;
}

// where a show begins: the open slide, or the nearest one that is shown
export function startAt(slides: readonly Part[], at: string) {
  if (shown(slides).some((s) => s.id === at)) return at;
  return step(slides, at, 1) ?? step(slides, at, -1) ?? slides[0]?.id ?? "";
}

// the slide with the number typed before Enter; past the end is the last one
export function numbered(slides: readonly Part[], typed: string) {
  const n = Number.parseInt(typed, 10);
  return n > 0 ? slides[Math.min(n, slides.length) - 1]?.id : undefined;
}

export const transitionOf = (slides: readonly Slide[]) =>
  slides.find((s) => s.transition)?.transition ?? "none";

// time counted up to `since`, running from then on; null while it is paused
export type Clock = { spent: number; since: number | null };

export const elapsed = (c: Clock, now: number) =>
  c.spent + (c.since === null ? 0 : Math.max(0, now - c.since));

export const toggled = (c: Clock, now: number): Clock =>
  c.since === null ? { ...c, since: now } : { spent: elapsed(c, now), since: null };

export const reset = (c: Clock, now: number): Clock => ({
  spent: 0,
  since: c.since === null ? null : now,
});

export function clockText(ms: number) {
  const s = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600);
  const rest = `${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  return h ? `${h}:${rest}` : rest;
}
