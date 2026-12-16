import { expect, it } from "vitest";
import { explain } from "../../src/editor/ask/explain";

it("turns agent failures into plain sentences", () => {
  expect(explain({ message: "Hourly limit reached for this design." })).toMatchObject({
    retry: false,
  });
  expect(explain({ message: "401 bad ticket" }).text).toMatch(/session expired/);
  expect(explain({ message: "AZURE_OPENAI_API_KEY is not set (role worker)" }).text).toMatch(
    /not set up/,
  );
  expect(explain({ message: "Failed to fetch" })).toMatchObject({ retry: true });
  expect(explain({ message: "AI_APICallError: Bad Request" })).toEqual({
    text: "Arture could not finish that one.",
    retry: true,
  });
});
