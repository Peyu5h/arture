import { expect, test } from "vitest";
import { slidesAsk, videoAsk } from "@/dashboard/start/kinds";
import { wantsDeck } from "@/editor/ask/brief";

test("what is asked for slides is always understood as slides", () => {
  const plain = "how a city can plant more trees";
  expect(slidesAsk("a deck on trees", "For anyone", "Any length", false)).toBe("a deck on trees");
  expect(slidesAsk(plain, "For anyone", "Any length", false)).toBe(`Slides: ${plain}`);
  expect(slidesAsk(plain, "For a lesson", "Any length", false)).toBe(
    `Slides for a lesson: ${plain}`,
  );
  expect(slidesAsk(plain, "For a pitch", "8 slides", false)).toBe(`8 slides for a pitch: ${plain}`);
  const outline = slidesAsk("Why\nHow\nWhen", "For a pitch", "8 slides", true);
  expect(outline).toContain("Why\nHow\nWhen");
  for (const whom of ["For anyone", "For a talk"])
    for (const count of ["Any length", "5 slides"])
      expect(wantsDeck(slidesAsk(plain, whom, count, false), true)).toBe(true);
  expect(wantsDeck(outline, true)).toBe(true);
});

test("a length is only said when somebody chose one", () => {
  expect(videoAsk("a countdown", "Any length")).toBe("a countdown");
  expect(videoAsk("a countdown", "15 seconds")).toContain("15 seconds");
});
