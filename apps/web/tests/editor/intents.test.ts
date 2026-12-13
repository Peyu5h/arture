import { expect, test } from "vitest";
import { instant } from "@/editor/ask/intents";

test("plain commands match without a model", () => {
  expect(instant("undo")?.id).toBe("undo");
  expect(instant("Undo that.")?.id).toBe("undo");
  expect(instant("delete this")?.id).toBe("delete");
  expect(instant("Remove the selected layers please")?.id).toBe("delete");
  expect(instant("align centre")?.id).toBe("align-center");
  expect(instant("Bring forward")?.id).toBe("forward");
  expect(instant("group")?.id).toBe("group");
  expect(instant("zoom to fit")?.id).toBe("zoom-fit");
});

test("requests that need judgement go to the agent", () => {
  expect(instant("delete the background")).toBeNull();
  expect(instant("make it bolder")).toBeNull();
  expect(instant("align the title with the logo")).toBeNull();
  expect(instant("undo the colour change and make the heading bigger")).toBeNull();
  expect(instant("")).toBeNull();
});
