import { z } from "zod";
import type { Words } from "@/editor/ask/run";

const Label = z.object({ label: z.string().min(3) });
const label = (input: unknown) => Label.safeParse(input).data?.label;

// the agent's work on a video, in the words a person would use
export const VIDEO: Words = {
  writes: new Set(["edit_timeline", "do_action"]),
  quiet: new Set(["read_timeline", "ask_user"]),
  thing: "clip",
  doing(name, input) {
    if (name === "find_silences") return "Listening for pauses";
    if (name === "find_stock") return "Looking for pictures";
    if (name === "look") return "Checking how it looks";
    if (name === "read_timeline") return "Reading the timeline";
    return name === "edit_timeline" || name === "do_action"
      ? (label(input) ?? "Editing the timeline")
      : "Thinking";
  },
  did(name, input) {
    if (name === "find_silences") return "Listened for pauses";
    if (name === "find_stock") return "Looked through pictures";
    if (name === "look") return "Checked how it looks";
    return label(input) ?? "Edited the timeline";
  },
};
