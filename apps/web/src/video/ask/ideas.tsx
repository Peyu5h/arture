import { type Starter, Starters } from "@arture/ui/agent";
import type { Timeline } from "@arture/video";
import { Clapperboard, Megaphone, Scissors, Smartphone, Timer, Type } from "lucide-react";

const ic = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;
type Idea = Omit<Starter, "onPick"> & { prompt: string };

const NEW: Idea[] = [
  {
    title: "Opening title",
    note: "Five seconds, one line after another",
    icon: <Clapperboard {...ic} />,
    prompt: "A five second opening title for the Mill Square market, Saturdays 8 to 1",
  },
  {
    title: "Promo for an opening",
    note: "Upright, with pictures and music",
    icon: <Megaphone {...ic} />,
    prompt:
      "An upright promo for the opening of Northside Bakery, Saturday 12 June from 8, free coffee for the first 50",
  },
  {
    title: "Countdown",
    note: "Big numbers, one a second",
    icon: <Timer {...ic} />,
    prompt: "A countdown from 5 to 1, one big number a second",
  },
];
const REEL: Idea = {
  title: "Make a reel of these",
  note: "Cut to music, with titles",
  icon: <Clapperboard {...ic} />,
  prompt: "Make a short upright reel of these clips",
};
const EDIT: Idea[] = [
  {
    title: "Cut the pauses",
    note: "Closes the gaps between sentences",
    icon: <Scissors {...ic} />,
    prompt: "Cut the pauses",
  },
  {
    title: "Add a title",
    note: "Over the first shot",
    icon: <Type {...ic} />,
    prompt: "Put a title at the start",
  },
  {
    title: "Make it 30 seconds",
    note: "Keeps the strongest parts",
    icon: <Timer {...ic} />,
    prompt: "Make it 30 seconds",
  },
  {
    title: "Upright for stories",
    note: "Every picture and text refitted",
    icon: <Smartphone {...ic} />,
    prompt: "Make it upright for stories",
  },
];

export function AskEmpty({ tl, onPick }: { tl: Timeline; onPick: (text: string) => void }) {
  const empty = !tl.store.end;
  const shots = [...tl.store.allClips()].flatMap((c) =>
    c.type === "video" || c.type === "image" ? c.asset : [],
  );
  // several files are material for a reel, one is something to tidy
  const edits = new Set(shots).size > 2 ? [REEL, ...EDIT.slice(1)] : EDIT;
  const starters = (empty ? NEW : edits).map(({ prompt, ...s }) => ({
    ...s,
    onPick: () => onPick(prompt),
  }));
  return empty ? (
    <Starters
      greeting="What are we making?"
      sub="Describe it, or bring in footage and say what to do with it."
      starters={starters}
    />
  ) : (
    <Starters
      greeting="What should we change?"
      sub="Ask for any edit. Select a clip to talk about just that one."
      starters={starters}
    />
  );
}

// what would still help this edit, most useful first
export function nextIdeas({ store }: Timeline) {
  const clips = [...store.allClips()];
  const { w, h } = store.project;
  const music = clips.findLast((c) => c.type === "audio");
  return [
    !clips.some((c) => c.type === "text") && ["Add a title", "Put a title at the start"],
    music && !music.fadeOut && ["Fade the music out", "Fade the music out at the end"],
    w > h && ["Upright for stories", "Make it upright for stories"],
    clips.some((c) => c.type === "video") && ["A little faster", "Make it a little faster"],
    clips.some((c) => c.type === "text") && ["Bigger words", "Make the words bigger"],
  ]
    .flatMap((x) => (x ? [{ label: x[0]!, prompt: x[1]! }] : []))
    .slice(0, 3);
}
