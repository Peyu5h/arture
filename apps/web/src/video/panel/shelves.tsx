import { type ComponentType, lazy } from "react";
import type { Session } from "../session";

type Shown = ComponentType<{ session: Session }>;
const load = (get: () => Promise<Shown>) => lazy(() => get().then((m) => ({ default: m })));

// each comes when it is first opened
export const SHELVES: Partial<Record<string, Shown>> = {
  text: load(() => import("./text").then((m) => m.TextPanel)),
  stickers: load(() => import("./stickers").then((m) => m.StickersPanel)),
  transitions: load(() => import("./transitions").then((m) => m.TransitionsPanel)),
  effects: load(() => import("./effects").then((m) => m.EffectsPanel)),
  animations: load(() => import("./animations").then((m) => m.AnimationsPanel)),
  sounds: load(() => import("./sounds").then((m) => m.SoundsPanel)),
  templates: load(() => import("./templates").then((m) => m.TemplatesPanel)),
  captions: load(() => import("../captions/panel").then((m) => m.CaptionsPanel)),
};
