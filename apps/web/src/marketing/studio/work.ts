import type { Mood } from "@arture/ui/agent";
import type { ReactNode } from "react";
import type { Stage } from "../script";

export type Tool = "move" | "frame" | "pen" | "text" | "photo";

// what the panels around the canvas show; the canvas itself is moved directly
export type View = {
  mood: Mood;
  say: string;
  step: number;
  tool: Tool;
  layers: number;
  picked: string | null;
};
export type Show = (v: Partial<View>) => void;

// a layer, and what the panel on the right has to say about it: facts, or a photo's sliders
export type Part = { id: string; name: string; facts?: [string, string][]; photo?: number };

// one poster made from one sentence: drawn finished, draw takes it apart and builds it again
export type Work = {
  brief: string;
  alt: string;
  steps: string[];
  tools: Tool[];
  swatches: string[];
  parts: Part[];
  done: View;
  Art: () => ReactNode;
  // an outline for something that stands at an angle
  Over?: () => ReactNode;
  draw: (s: Stage, show: Show) => Promise<void>;
};
