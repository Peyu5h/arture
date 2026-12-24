import { type Starter, Starters } from "@arture/ui/agent";
import { AlignLeft, Columns3, Languages, Palette, Type } from "lucide-react";
import { SHOWCASES } from "./showcase";

const ic = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;
const IDEAS = {
  title: "Three ideas at once",
  note: "Three designers, you pick",
  icon: <Columns3 {...ic} />,
  prompt: "Three options for a farmers market poster, Saturdays 8 to 1 at Mill Square",
};
const EDIT = [
  {
    title: "Make it bolder",
    note: "Larger type, stronger contrast",
    icon: <Type {...ic} />,
    prompt: "Make this design bolder and more modern, keep the words",
  },
  {
    title: "Tidy up",
    note: "Spacing, alignment and sizes",
    icon: <AlignLeft {...ic} />,
    prompt: "Tidy up the spacing and alignment",
  },
  {
    title: "Translate",
    note: "Every word, same layout",
    icon: <Languages {...ic} />,
    prompt: "Translate all the text",
  },
];

export function AskEmpty({
  blank,
  onPick,
  onStyles,
}: {
  blank: boolean;
  onPick: (text: string) => void;
  onStyles: () => void;
}) {
  const ask = ({ prompt, ...s }: Omit<Starter, "onPick"> & { prompt: string }): Starter => ({
    ...s,
    onPick: () => onPick(prompt),
  });
  if (blank)
    return (
      <Starters
        greeting="What are we making?"
        sub="Describe it, or watch a finished example being made."
        starters={[
          ...SHOWCASES.map((s) => ask({ ...s, picture: `/showcase/${s.id}.webp` })),
          ask(IDEAS),
        ]}
      />
    );
  const styles = {
    title: "Try other styles",
    note: "Four new sets of colours and type",
    icon: <Palette {...ic} />,
    onPick: onStyles,
  };
  return (
    <Starters
      greeting="What should we change?"
      sub="Ask for anything. Select a layer to talk about just that part."
      starters={[styles, ...EDIT.map(ask)]}
    />
  );
}
