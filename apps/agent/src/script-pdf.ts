import type { Script } from "./script-files";
import { call, json, streamed, text } from "./script-parts";

const edit = (label: string, edits: object[]) => streamed("edit_pdf", { label, edits });

// reads first when it is asked about the file, else changes it at once
export const pdfStep: Script = (ask, last) => {
  if (last?.toolName === "read") {
    const { text: said = "" } = json(last) as { text?: string };
    return text(`It says: ${said.split("\n")[1] ?? ""} (offline model)`);
  }
  if (last) {
    const { ok, error } = json(last) as { ok?: boolean; error?: string };
    return text(ok ? "Done. (offline model)" : `That did not work: ${error}. (offline model)`);
  }
  if (/\bsum\b/i.test(ask)) return call("read", { pages: [1] });
  if (/\bblack out\b/i.test(ask))
    return edit("Black out the name", [{ do: "hide", find: "Maya Lind" }]);
  if (/\bmark\b/i.test(ask))
    return edit("Mark the rent", [
      { do: "mark", as: "highlight", find: "The rent is 420 a month" },
      { do: "note", text: "Due on the first day of each month", find: "2. Rent" },
    ]);
  if (/\bform\b/i.test(ask))
    return edit("Fill in the form", [
      { do: "fill", field: "name", value: "Maya Lind" },
      { do: "fill", field: "agree", value: true },
    ]);
  if (/\bnumber\b/i.test(ask))
    return edit("Number the pages", [
      { do: "every", numbers: { look: "Page 1 of 9" } },
      { do: "move", pages: [2], before: 1 },
      { do: "turn", pages: [1], by: 180 },
    ]);
  if (/\bmargins\b/i.test(ask))
    return edit("Trim the margins", [{ do: "crop", pages: [1, 2], cut: "margins" }]);
  if (/\bwrong\b/i.test(ask))
    return edit("Change two things", [
      { do: "text", page: 1, text: "New", x: 60, y: 200 },
      { do: "layer", id: "nothing", x: 1 },
    ]);
  return edit("Change the month", [
    { do: "replace", find: "May", with: "June" },
    { do: "mark", as: "highlight", find: "Rent" },
    { do: "note", text: "Changed from May", find: "Rent" },
    { do: "text", page: 1, text: ask.slice(0, 40), x: 60, y: 200, size: 14 },
  ]);
};
