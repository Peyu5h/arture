import { EditLayers, Retouch } from "@arture/ai-client/photo";
import { expect, it } from "vitest";
import { asked, step } from "./file-kit";

it("the scripted one looks, sets light and words, and retouches", () => {
  expect(asked("photo", "Make it look its best").name).toBe("look");
  for (const input of [
    asked("photo", "Make it look its best", "look").input,
    asked("photo", "Open late").input,
    asked("photo", "Crop it").input,
    asked("photo", "A blank one").input,
  ])
    expect(EditLayers.safeParse(input).error).toBeUndefined();
  expect(Retouch.safeParse(asked("photo", "Remove the background").input).success).toBe(true);
  const failed = step("photo", "Crop it", "edit_layers", { ok: false, error: "no layer" });
  expect(failed.map((p) => ("delta" in p ? p.delta : "")).join("")).toContain("no layer");
});
