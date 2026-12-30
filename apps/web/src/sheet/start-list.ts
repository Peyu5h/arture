// the ways to begin a sheet, apart from what is on them, so that the dashboard stays light
export const SHEET_STARTS = [
  { id: "blank", label: "Blank sheet", note: "Just start typing" },
  { id: "budget", label: "Monthly budget", note: "Planned against spent" },
  { id: "invoice", label: "Invoice", note: "Adds itself up" },
  { id: "plan", label: "Project plan", note: "Tasks, dates and people" },
] as const;
export type SheetStart = (typeof SHEET_STARTS)[number]["id"];
