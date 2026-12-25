import { Repeat } from "lucide-react";
import { jump, setRange } from "../actions";
import type { Command, Ctx } from "./types";

const step = (id: string, label: string, keys: string, by: (c: Ctx) => number): Command => ({
  id,
  label,
  group: "Playback",
  keys,
  run: (c) => c.session.player.step(by(c)),
});

export const PLAYBACK: Command[] = [
  {
    id: "play",
    label: "Play or pause",
    group: "Playback",
    keys: "Space",
    run: (c) => c.session.player.toggle(),
  },
  {
    id: "shuttle-back",
    label: "Play backwards, again for faster",
    group: "Playback",
    keys: "J",
    run: (c) => c.session.player.shuttle(-1),
  },
  {
    id: "shuttle-stop",
    label: "Stop",
    group: "Playback",
    keys: "K",
    run: (c) => c.session.player.pause(),
  },
  {
    id: "shuttle-on",
    label: "Play, again for faster",
    group: "Playback",
    keys: "L",
    run: (c) => c.session.player.shuttle(1),
  },
  step("back", "Back one frame", "Left", () => -1),
  step("forward", "Forward one frame", "Right", () => 1),
  step("back-second", "Back one second", "Shift Left", (c) => -c.session.tl.store.project.fps),
  step(
    "forward-second",
    "Forward one second",
    "Shift Right",
    (c) => c.session.tl.store.project.fps,
  ),
  {
    id: "previous",
    label: "Previous cut or marker",
    group: "Playback",
    keys: "Up",
    run: (c) => jump(c, -1),
  },
  {
    id: "next",
    label: "Next cut or marker",
    group: "Playback",
    keys: "Down",
    run: (c) => jump(c, 1),
  },
  {
    id: "start",
    label: "Go to the start",
    group: "Playback",
    keys: "Home",
    run: (c) => c.session.player.seek(0),
  },
  {
    id: "end",
    label: "Go to the end",
    group: "Playback",
    keys: "End",
    run: (c) => c.session.player.seek(c.session.player.end),
  },
  {
    id: "loop",
    label: "Loop",
    group: "Playback",
    keys: "Shift L",
    icon: Repeat,
    run: ({ session: { player } }) => player.setLoop(!player.getState().loop),
  },
  {
    id: "range-start",
    label: "Loop from here",
    group: "Playback",
    keys: "I",
    run: (c) => setRange(c, "from"),
  },
  {
    id: "range-end",
    label: "Loop up to here",
    group: "Playback",
    keys: "O",
    run: (c) => setRange(c, "to"),
  },
  {
    id: "range-clear",
    label: "Loop no part of it",
    group: "Playback",
    keys: "Shift X",
    when: (c) => !!c.session.player.getState().range,
    run: (c) => c.session.player.setRange(null),
  },
];
