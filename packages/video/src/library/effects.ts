import type { EffectType } from "../model/effect";

export const EFFECT_KINDS = [
  "Screen",
  "Film and light",
  "Weather",
  "Motion",
  "Shape",
  "Art",
] as const;
export interface EffectStyle {
  id: EffectType;
  name: string;
  group: (typeof EFFECT_KINDS)[number];
  about: string;
}
const of = (
  group: EffectStyle["group"],
  id: EffectType,
  name: string,
  about: string,
): EffectStyle => ({ id, name, group, about });

export const EFFECTS: readonly EffectStyle[] = [
  of("Screen", "glitch", "Glitch", "A broken signal that jumps. Tech, tension, a hard beat."),
  of("Screen", "split", "Colour split", "Red and blue drift apart at the edges. Dreamy or dizzy."),
  of("Screen", "vhs", "Tape", "A worn VHS cassette: soft colour, lines and a rolling band."),
  of("Screen", "tv", "Old TV", "A curved glass screen with lines. Retro, broadcast."),
  of("Screen", "static", "Static", "Noise of a channel that is not there."),
  of("Screen", "night", "Night vision", "Green, grainy and round. A camera in the dark."),
  of("Film and light", "grain", "Film grain", "Fine moving specks that take the digital edge off."),
  of("Film and light", "old-film", "Old film", "Sepia, scratches and dust from a silent movie."),
  of(
    "Film and light",
    "light-leak",
    "Light leak",
    "Warm light creeping in from the sides. Summer, memory.",
  ),
  of("Film and light", "glow", "Glow", "Bright parts bloom into soft light. Weddings, dreams."),
  of(
    "Film and light",
    "bokeh",
    "Bokeh",
    "Round lights out of focus floating by. Evening, festive.",
  ),
  of("Film and light", "flash", "Flash", "A burst of white each second, like a camera."),
  of("Film and light", "flicker", "Flicker", "Light that comes and goes, as from a candle."),
  of("Weather", "snow", "Snow", "Flakes falling in front of the picture. Winter."),
  of("Weather", "rain", "Rain", "Streaks of rain and a darker sky."),
  of("Motion", "shake", "Camera shake", "A hand holding the camera. Action, urgency."),
  of("Motion", "pulse", "Beat", "A small punch in, twice a second. Made for music."),
  of("Motion", "wave", "Under water", "The picture bends slowly like water."),
  of("Motion", "rush", "Rush", "Everything streaks away from the middle. Speed."),
  of("Motion", "double", "Double vision", "Two pictures that drift apart and back."),
  of("Shape", "mosaic", "Mosaic", "Big square pixels. Hides a face or a number plate."),
  of("Shape", "mirror", "Mirror", "A part of the picture shown again the other way round."),
  of("Shape", "kaleidoscope", "Kaleidoscope", "Slowly turning wedges of the picture."),
  of("Shape", "bulge", "Fisheye", "The middle swells, as through a door viewer."),
  of("Shape", "grid", "Grid", "The same picture many times over, side by side."),
  of("Art", "halftone", "Halftone", "Printed dots on paper, like a comic or a newspaper."),
  of("Art", "poster", "Poster", "A few flat colours with dark outlines. Cartoon."),
  of("Art", "sketch", "Sketch", "Pencil lines on paper."),
  of("Art", "duotone", "Duotone", "Only two colours, dark blue and peach."),
  of("Art", "thermal", "Heat camera", "Dark is cold and light is hot."),
  of("Art", "negative", "Negative", "Every colour turned into its opposite."),
];
