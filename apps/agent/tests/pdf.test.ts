import { EditPdf, ReadPdf } from "@arture/ai-client/pdf";
import { expect, it } from "vitest";
import { asked, step } from "./file-kit";

const said = (parts: ReturnType<typeof step>) =>
  parts.map((p) => ("delta" in p ? p.delta : "")).join("");

it("the scripted one reads before it answers, and changes a file in one batch", () => {
  const read = asked("pdf", "Sum up this file");
  expect(read.name).toBe("read");
  expect(ReadPdf.safeParse(read.input).success).toBe(true);
  const text = "page 1, 400 x 500:\n1| Rent is due";
  expect(said(step("pdf", "Sum up this file", "read", { ok: true, text }))).toContain(
    "Rent is due",
  );
  for (const ask of ["Black out names", "Fill in the form", "Number the pages", "Say June"])
    expect(EditPdf.safeParse(asked("pdf", ask).input).error).toBeUndefined();
  const failed = step("pdf", "Say June", "edit_pdf", { ok: false, error: "no page 9" });
  expect(said(failed)).toContain("no page 9");
});
