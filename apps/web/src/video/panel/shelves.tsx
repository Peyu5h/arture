import { LOCAL } from "@arture/engine";
import { type ComponentType, lazy } from "react";
import { bringBack } from "@/components/history/restore";
import type { Session } from "../session";

type Shown = ComponentType<{ session: Session }>;
const load = (get: () => Promise<Shown>) => lazy(() => get().then((m) => ({ default: m })));

// each comes when it is first opened
const History = lazy(() => import("@/components/history/panel"));
const Past: Shown = ({ session }) => (
  <History
    id={session.id}
    ydoc={session.ydoc}
    onRestore={(was) => {
      session.use(null);
      bringBack(session.ydoc, was, LOCAL);
      // a file it used may have been taken off this device since
      void session.findMissing();
    }}
  />
);

export const SHELVES: Partial<Record<string, Shown>> = {
  text: load(() => import("./text").then((m) => m.TextPanel)),
  stickers: load(() => import("./stickers").then((m) => m.StickersPanel)),
  transitions: load(() => import("./transitions").then((m) => m.TransitionsPanel)),
  effects: load(() => import("./effects").then((m) => m.EffectsPanel)),
  animations: load(() => import("./animations").then((m) => m.AnimationsPanel)),
  sounds: load(() => import("./sounds").then((m) => m.SoundsPanel)),
  templates: load(() => import("./templates").then((m) => m.TemplatesPanel)),
  history: Past,
  captions: load(() => import("../captions/panel").then((m) => m.CaptionsPanel)),
};
