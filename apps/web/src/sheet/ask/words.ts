import { z } from "zod";
import type { Words } from "@/editor/ask/run";

const Label = z.object({ label: z.string().min(3) });
const label = (input: unknown) => Label.safeParse(input).data?.label;

// the agent's work on a sheet, in the words a person would use
export const SHEET: Words = {
  writes: new Set(["edit_sheet"]),
  quiet: new Set(["ask_user"]),
  thing: "sheet",
  doing: (name, input) =>
    name === "edit_sheet"
      ? (label(input) ?? "Writing in the sheet")
      : name === "read_sheet"
        ? "Reading the sheet"
        : "Thinking",
  did: (name, input) =>
    name === "read_sheet" ? "Read the sheet" : (label(input) ?? "Changed the sheet"),
};
