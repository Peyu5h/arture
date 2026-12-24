import { Starters } from "@arture/ui/agent";

const NEW = [
  {
    title: "A poster for a late-night jazz session",
    prompt: "Poster for a late-night jazz session, Friday 9 pm at The Lantern Hall",
  },
  {
    title: "An Instagram post for a weekend bakery sale",
    prompt: "Instagram post for a weekend sale at my bakery, 20% off everything",
  },
  {
    title: "Three options for a summer festival",
    prompt: "Three options for an outdoor summer festival poster called Golden Hour",
  },
];
const EDIT = [
  {
    title: "Make it bolder and more modern",
    prompt: "Make this design bolder and more modern, keep the words",
  },
  { title: "Translate it to Spanish", prompt: "Translate all the text to Spanish" },
  { title: "Tidy up spacing and alignment", prompt: "Tidy up the spacing and alignment" },
];

export function AskEmpty({ blank, onPick }: { blank: boolean; onPick: (text: string) => void }) {
  return blank ? (
    <Starters
      greeting="What are we making?"
      sub="Describe it and watch it take shape on the canvas."
      starters={NEW}
      onPick={onPick}
    />
  ) : (
    <Starters
      greeting="What should we change?"
      sub="Select a layer first to talk about just that part."
      starters={EDIT}
      onPick={onPick}
    />
  );
}
