import type { Held, Mood } from "@arture/ui/agent";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Stage } from "../script";

export type Status = { step: number; mood: Mood; say: string };
export type Show = (v: Partial<Status>) => void;

// one kind of work: the art is drawn finished, play takes it apart and builds it again
export type Flow = {
  id: string;
  name: string;
  Icon: LucideIcon;
  // where the dashboard starts it; without one it is still to come
  make?: "design" | "slides" | "video" | "photo";
  ask: string;
  steps: string[];
  done: string;
  held: Held;
  alt: string;
  Art: () => ReactNode;
  play: (s: Stage, show: Show) => Promise<void>;
};
