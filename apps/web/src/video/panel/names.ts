import {
  AudioLines,
  Blend,
  Captions,
  CaseSensitive,
  Clapperboard,
  History,
  LayoutTemplate,
  Orbit,
  Shapes,
  SlidersHorizontal,
  Sparkle,
} from "lucide-react";
import type { RailItem } from "@/components/frame/rail";

// what the left side shows: the agent, or a shelf of things to add
export type Shelf =
  | "media"
  | "text"
  | "stickers"
  | "transitions"
  | "effects"
  | "animations"
  | "sounds"
  | "captions"
  | "templates"
  | "history"
  | "adjust";
export type Panel = "ask" | Shelf;
export const NAMES: readonly RailItem<Shelf>[] = [
  { id: "media", label: "Media", Icon: Clapperboard },
  { id: "templates", label: "Templates", Icon: LayoutTemplate },
  { id: "text", label: "Text", Icon: CaseSensitive },
  { id: "stickers", label: "Stickers", Icon: Shapes },
  { id: "transitions", label: "Transitions", Icon: Blend },
  { id: "effects", label: "Effects", Icon: Sparkle },
  { id: "animations", label: "Animate", Icon: Orbit },
  { id: "sounds", label: "Sounds", Icon: AudioLines },
  { id: "captions", label: "Captions", Icon: Captions },
  { id: "history", label: "History", Icon: History },
  // the inspector has its own column on wide screens
  { id: "adjust", label: "Adjust", Icon: SlidersHorizontal, className: "lg:hidden" },
];
