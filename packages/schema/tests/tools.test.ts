import { expect, test } from "vitest";
import { z } from "zod";
import { EditPhoto, OpBatch, PHOTO_EDITS } from "../src";

test("photo edits are known by the words people use for them", () => {
  const edit = (word: string) => EditPhoto.safeParse({ id: "a", edit: word }).data?.edit;
  expect(
    ["remove_background", "cut out", "Remove", "outpaint", "improve quality"].map(edit),
  ).toEqual(["cutout", "cutout", "erase", "expand", "enhance"]);
  expect(PHOTO_EDITS.map(edit)).toEqual([...PHOTO_EDITS]);
  expect(edit("rotate")).toBeUndefined();
  expect(EditPhoto.parse({ id: "a", edit: "expand", ratio: "16 x 9" }).ratio).toBe("16:9");
});

test("the model is still told the exact words, for input and output alike", () => {
  for (const io of ["input", "output"] as const) {
    const photo = z.toJSONSchema(EditPhoto, { io }) as { required: string[]; properties: object };
    expect(photo.required).toEqual(["id", "edit"]);
    expect(photo.properties).toMatchObject({ edit: { enum: [...PHOTO_EDITS] } });
    expect(JSON.stringify(z.toJSONSchema(OpBatch, { io }))).toContain('"const":"distribute"');
  }
});
