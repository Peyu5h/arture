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
    title: "Announcement for stories",
    note: "Upright, a few words at a time",
    icon: <Megaphone {...ic} />,
    prompt: "An upright story that says the reading room is open late on Fridays, until 9",
  },
  {
    title: "Countdown",
    note: "Big numbers, one a second",
    icon: <Timer {...ic} />,
    prompt: "A countdown from 5 to 1, one big number a second",
  },
];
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

export function AskEmpty({ empty, onPick }: { empty: boolean; onPick: (text: string) => void }) {
  const starters = (empty ? NEW : EDIT).map(({ prompt, ...s }) => ({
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
