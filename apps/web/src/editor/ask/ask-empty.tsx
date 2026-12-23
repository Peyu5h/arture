import { Starters } from "@arture/ui/agent";
import { Brush, ImagePlus, Languages, Tag } from "lucide-react";

const i = { size: 14, strokeWidth: 1.5 };
const STARTERS = [
  {
    title: "Poster for a weekend sale at my bakery",
    prompt: "Make a poster for a weekend sale at my bakery",
    icon: <Brush {...i} />,
  },
  {
    title: "Translate the headline to Spanish",
    prompt: "Translate the headline to Spanish",
    icon: <Languages {...i} />,
  },
  {
    title: "Add the price under the title",
    prompt: "Add the price, $49, under the title",
    icon: <Tag {...i} />,
  },
  {
    title: "A photo placeholder on the right",
    prompt: "Add a photo placeholder on the right half",
    icon: <ImagePlus {...i} />,
  },
];

export function AskEmpty({ onPick }: { onPick: (text: string) => void }) {
  return (
    <Starters
      greeting="What are we making?"
      sub="Edits land on the canvas as I work. Select layers to scope it."
      starters={STARTERS}
      commands={["zoom to fit", "new page", "undo"]}
      onPick={onPick}
    />
  );
}
