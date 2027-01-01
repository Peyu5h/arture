import {
  Aperture,
  CropIcon,
  ImagePlus,
  LayoutTemplate,
  Scissors,
  Sun,
  Type,
  Wand2,
} from "lucide-react";
import { useMemo } from "react";
import { AskFile, type Idea } from "@/components/ask/file";
import { stepsOf } from "@/components/ask/history";
import { runNamed } from "@/lib/command";
import { beginReady } from "../bring";
import { COMMANDS } from "../commands";
import type { Session } from "../session";
import { useSession } from "../use-session";
import { perform } from "./perform";
import { told } from "./told";
import { PHOTO } from "./words";

const NEW: Idea[] = [
  {
    title: "Find me a photo",
    note: "From three libraries",
    Icon: ImagePlus,
    prompt: "Begin with a calm photo of the sea at dusk",
  },
  {
    title: "A cover picture",
    note: "Wide, with room for a title",
    Icon: LayoutTemplate,
    prompt: "A wide cover picture with a calm photo and a short title on it",
  },
];
const CHANGE: Idea[] = [
  {
    title: "Make it look its best",
    note: "Light, colour, a straight horizon",
    Icon: Sun,
    prompt:
      "Make this photo look its best: light, colour, and a level horizon, and keep it natural",
  },
  {
    title: "Remove the background",
    note: "Only the subject stays",
    Icon: Scissors,
    prompt: "Remove the background",
  },
  {
    title: "Crop it for a post",
    note: "4:5 round what matters",
    Icon: CropIcon,
    prompt: "Crop it to 4:5 round what matters most in it",
  },
  {
    title: "Put a title on it",
    note: "Where it is calm, and easy to read",
    Icon: Type,
    prompt: "Put a short title on this photo where it is calm, and make it easy to read",
  },
];
const IDEAS = [
  { label: "Warmer evening light", prompt: "Give it warm evening light" },
  { label: "A look like film", prompt: "Give it a look like film, not too strong" },
  { label: "Bring back the sky", prompt: "Bring back the sky, and leave the rest" },
];

export default function AskPanel({
  s,
  focus,
  onClose,
}: {
  s: Session;
  focus: number;
  onClose: () => void;
}) {
  useSession(s);
  const steps = useMemo(() => stepsOf(s.photo.history), [s]);
  const { empty } = s.photo;
  const area = !!s.chosen;
  const layer = s.photo.layers.length > 1 ? s.layer : undefined;
  return (
    <AskFile
      focus={focus}
      onClose={onClose}
      work={{
        id: s.id,
        kind: "photo",
        what: "photo",
        words: PHOTO,
        working: "Working on the photo",
        steps,
        told: () => told(s),
        perform: (tool, input) => perform(s, tool, input),
        fill: (what) => beginReady(s, what),
        act: (q) =>
          runNamed(s, COMMANDS, q, (on) => {
            if (!s.photo.layer(on)) return `there is no layer "${on}"`;
            s.pick(on);
          }),
        greeting: empty ? "What picture do you need?" : "What should we change?",
        sub: empty
          ? "Say what it is for, and Arture finds a photo to begin with."
          : "Light, colour, layers and words, each as a step you can take back.",
        starters: empty ? NEW : CHANGE,
        ideas: () => IDEAS,
        placeholder: area ? "Change the selected area" : "Describe a change or a look",
        chip: {
          icon: area ? (
            <Wand2 size={13} strokeWidth={1.5} className="shrink-0" />
          ) : (
            <Aperture size={13} strokeWidth={1.5} className="shrink-0" />
          ),
          label: area ? "Selected area" : (layer?.name ?? "Whole photo"),
          title: area
            ? "Arture works on the area you selected"
            : layer
              ? "Arture starts from the chosen layer"
              : "Arture works on the whole photo",
          onClear: area ? () => s.choose(null) : undefined,
        },
      }}
    />
  );
}
