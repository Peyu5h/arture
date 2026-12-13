import { Starters } from "@arture/ui/agent";
import { Brush, ImagePlus, IndianRupee, Languages } from "lucide-react";

const i = { size: 14, strokeWidth: 1.5 };
const STARTERS = [
  {
    title: "Poster for a Diwali sale at my sweet shop",
    prompt: "Make a poster for a Diwali sale at my sweet shop",
    icon: <Brush {...i} />,
  },
  {
    title: "Tamil heading for our tiffin menu",
    prompt: "Add a Tamil heading for our tiffin menu",
    icon: <Languages {...i} />,
  },
  {
    title: "Price ₹199 under the title",
    prompt: "Add the price ₹199 under the title",
    icon: <IndianRupee {...i} />,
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
