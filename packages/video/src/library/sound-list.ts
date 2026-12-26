import { FILES } from "./sounds.gen";

export const MUSIC_GROUPS = ["Calm", "Bright", "Strong"] as const;
export const EFFECT_GROUPS = ["Movement", "Hits", "Small sounds"] as const;
type SoundGroup = (typeof MUSIC_GROUPS)[number] | (typeof EFFECT_GROUPS)[number];
export interface Sound {
  id: string;
  name: string;
  group: SoundGroup;
  about: string;
  seconds: number;
  bytes: number;
  // how loud it is from beginning to end, 0 to 9
  bars: string;
}

const SAID: Record<(typeof FILES)[number]["id"], [name: string, group: SoundGroup, about: string]> =
  {
    morning: ["Morning", "Calm", "Slow upright piano over soft strings, for quiet or warm stories"],
    focus: ["Focus", "Calm", "A still, wide pad with a few harp notes, for thinking and wellness"],
    coffee: ["Coffee", "Calm", "Easy electric piano and a lazy beat, for talking over"],
    waltz: ["Waltz", "Calm", "Harp and flute in three, for gentle or old-time pictures"],
    sunny: ["Sunny", "Bright", "Plucked strings, marimba and claps, for food, family and tips"],
    forward: ["Forward", "Bright", "A light, steady beat with piano, for products and how-tos"],
    tiptoe: ["Tiptoe", "Bright", "Sneaky marimba and bass, for jokes and curious moments"],
    drive: ["Drive", "Strong", "A night-time synth beat with a slow tune, for travel and tech"],
    dark: ["Late", "Strong", "A straight club beat with short chords, for fashion and events"],
    moment: ["Moment", "Strong", "Fast strings, horns and drums that build, for big reveals"],
    horizon: [
      "Horizon",
      "Strong",
      "Slow, wide strings without a beat, for openings and landscapes",
    ],
    whoosh: ["Whoosh", "Movement", "Air rushing past, for a transition or words flying in"],
    swipe: ["Swipe", "Movement", "A short, light brush of air, for fast cuts"],
    "fly-by": ["Fly by", "Movement", "A deep pass from left to right, for big things moving"],
    riser: ["Riser", "Movement", "Climbs for two seconds, to end right on a reveal"],
    swell: ["Cymbal swell", "Movement", "A cymbal that grows and fades, into a new scene"],
    hit: ["Big hit", "Hits", "A deep drum with a long tail, for a title or a reveal"],
    drop: ["Drop", "Hits", "Bass falling away, when something is taken off"],
    clap: ["Clap", "Hits", "One clap, to mark a beat"],
    scratch: ["Scratch", "Hits", "A record pulled back, for a sudden stop or a joke"],
    click: ["Click", "Small sounds", "A mouse or a switch, for a button being pressed"],
    pop: ["Pop", "Small sounds", "A soft bubble, for stickers and words popping in"],
    ding: ["Ding", "Small sounds", "One clear bell, for a tip or a message"],
    success: ["Success", "Small sounds", "Four rising bells, when something is done"],
    sparkle: ["Sparkle", "Small sounds", "A run of tiny bells, for clean, new or magic"],
    wrong: ["Wrong", "Small sounds", "A short buzzer, for a mistake or a no"],
    camera: ["Camera", "Small sounds", "A shutter, for a photo or a freeze"],
    keyboard: ["Keyboard", "Small sounds", "Two seconds of typing, under text being written"],
  };

export const SOUNDS: readonly Sound[] = FILES.map((f) => {
  const [name, group, about] = SAID[f.id];
  return { ...f, name, group, about };
});
export const isMusic = (s: Sound) => (MUSIC_GROUPS as readonly string[]).includes(s.group);
