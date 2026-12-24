import { type Starter, Starters } from "@arture/ui/agent";
import { AlignLeft, Languages, Palette, Type } from "lucide-react";

const ic = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true } as const;
const NEW = [
  {
    title: "Club night",
    note: "Poster",
    picture: "/thumbs/night-shift.webp",
    prompt: "Poster for a late-night club session, Friday 9 pm at The Lantern Hall",
  },
  {
    title: "Weekend sale",
    note: "Instagram story",
    picture: "/thumbs/weekend-sale.webp",
    prompt: "Instagram story for a weekend sale at my shop, 40% off everything",
  },
  {
    title: "Birthday party",
    note: "Invitation",
    picture: "/thumbs/birthday-invite.webp",
    prompt: "Birthday party invitation for Leo, who turns 5, Saturday 4 to 7 pm",
  },
  {
    title: "Three ideas at once",
    note: "Three designers, you pick",
    picture: "/thumbs/form-follows.webp",
    prompt: "Three options for an outdoor summer festival poster called Golden Hour",
  },
];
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
        sub="Describe it, or start from one of these."
        starters={NEW.map(ask)}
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
