import { labelled } from "@/components/ask/words";

// the agent's work on a sheet, in the words a person would use
export const SHEET = labelled({
  thing: "sheet",
  writes: ["edit_sheet"],
  tools: {
    read_sheet: ["Reading the sheet", "Read the sheet"],
    edit_sheet: ["Writing in the sheet", "Changed the sheet"],
  },
});
