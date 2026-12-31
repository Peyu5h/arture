import { EditSheet } from "@arture/ai-client/sheet";
import { expect, it } from "vitest";
import { asked, step } from "./file-kit";

it.each(["A budget", "Sort it", "A chart", "Add a total", "Highlight it", "A summary"])(
  "the scripted one answers %s",
  (ask) => {
    expect(EditSheet.safeParse(asked("sheet", ask).input).success).toBe(true);
    const said = step("sheet", ask, "edit_sheet", { ok: true, results: "B5 $6" });
    expect(JSON.stringify(said)).toContain("$6");
  },
);
