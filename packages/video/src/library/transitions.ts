import type { TimelineOpInput } from "../model/ops";
import { type Clip, isVisual, type Transition, type TransitionType } from "../model/schema";
import type { Side } from "../model/style";
import type { Timeline } from "../model/timeline";
import { touching } from "../model/transition";

export const CUT_GROUPS = ["Dissolve", "Move", "Reveal", "Effect"] as const;
export interface CutStyle {
  id: string;
  name: string;
  group: (typeof CUT_GROUPS)[number];
  about: string;
  type: TransitionType;
  from?: Side;
  seconds: number;
}
const style = (
  group: CutStyle["group"],
  name: string,
  type: TransitionType,
  seconds: number,
  about: string,
  from?: Side,
): CutStyle => ({
  id: name.toLowerCase().replaceAll(" ", "-"),
  name,
  group,
  about,
  type,
  seconds,
  ...(from && { from }),
});

export const TRANSITIONS: readonly CutStyle[] = [
  style(
    "Dissolve",
    "Cross dissolve",
    "crossfade",
    0.6,
    "One picture fades into the next. Time passes, or a calm change of view.",
  ),
  style(
    "Dissolve",
    "Dip to black",
    "fade-black",
    0.8,
    "Down to black and up again. The end of a chapter or a day.",
  ),
  style(
    "Dissolve",
    "Dip to white",
    "fade-white",
    0.6,
    "Through a flash of white. Memories, light, a fresh start.",
  ),
  style(
    "Dissolve",
    "Blur",
    "blur",
    0.6,
    "Out of focus and back into it on the next picture. Soft and modern.",
  ),
  style(
    "Dissolve",
    "Luma fade",
    "luma",
    0.9,
    "The bright parts change first and the dark ones follow. Rich, for landscapes.",
  ),
  style(
    "Move",
    "Slide",
    "slide",
    0.5,
    "The next picture slides over the last from the right.",
    "right",
  ),
  style(
    "Move",
    "Slide up",
    "slide",
    0.5,
    "The next picture comes up over the last, like a feed being scrolled.",
    "down",
  ),
  style(
    "Move",
    "Push",
    "push",
    0.5,
    "The next picture pushes the last one out to the left.",
    "right",
  ),
  style(
    "Move",
    "Push up",
    "push",
    0.5,
    "The next picture pushes the last one out at the top.",
    "down",
  ),
  style(
    "Move",
    "Whip pan",
    "whip",
    0.4,
    "A fast smeared turn of the camera. Energy, a change of place.",
  ),
  style(
    "Move",
    "Zoom",
    "zoom",
    0.5,
    "Into the last picture and out into the next. Punchy, for beats in the music.",
  ),
  style(
    "Reveal",
    "Wipe",
    "wipe",
    0.6,
    "A straight edge crosses the picture from the left.",
    "left",
  ),
  style("Reveal", "Wipe down", "wipe", 0.6, "A straight edge comes down over the picture.", "up"),
  style(
    "Reveal",
    "Split",
    "split",
    0.6,
    "The last picture opens in the middle like a pair of doors.",
  ),
  style("Reveal", "Circle", "circle", 0.6, "The next picture grows out of a circle in the middle."),
  style(
    "Reveal",
    "Clock",
    "clock",
    0.8,
    "A hand sweeps round and leaves the next picture behind it. Time, countdowns.",
  ),
  style(
    "Reveal",
    "Page turn",
    "page",
    0.8,
    "The last picture is turned over like a page. Albums and stories.",
  ),
  style("Move", "Spin", "spin", 0.6, "Both turn round once, quickly. Travel, fun."),
  style("Move", "Flip", "flip", 0.7, "The picture turns round, with the next one on its back."),
  style("Reveal", "Blinds", "blinds", 0.7, "Slats open on the next picture."),
  style("Reveal", "Tiles", "tiles", 0.8, "Squares of the next picture pop up here and there."),
  style("Reveal", "Heart", "heart", 0.8, "The next picture grows out of a heart. Weddings, love."),
  style("Reveal", "Star", "star", 0.8, "The next picture grows out of a star. Children, prizes."),
  style(
    "Effect",
    "Glitch",
    "glitch",
    0.5,
    "The signal breaks and comes back changed. Tech, games.",
  ),
  style("Effect", "Pixels", "mosaic", 0.6, "Into big squares and out of them. Games, retro."),
  style("Effect", "Film burn", "burn", 0.9, "Warm light floods the picture. Travel, memories."),
  style("Effect", "Ripple", "ripple", 0.8, "The picture bends like water. Dreams, a look back."),
  style("Effect", "Shake", "shake", 0.4, "A jolt from one picture to the next. Hits in the music."),
  style("Effect", "Rush", "rush", 0.5, "Everything streaks away from the middle. Speed, sport."),
];

// the clips that start where another ends, on one track or on all of them
export const cutsOf = (tl: Timeline, trackId?: string): Clip[] =>
  tl.store
    .tracks("visual")
    .filter((t) => !trackId || t.id === trackId)
    .flatMap((t) => {
      const clips = tl.store.clips(t.id);
      return clips.filter((c, i) => isVisual(c) && touching(clips, i));
    });

export const writeTransition = (clips: readonly Clip[], transition: Transition | null) =>
  clips.map((c): TimelineOpInput => ({ op: "update", id: c.id, props: { transition } }));
