import { expect, it } from "vitest";
import { subject, wantsOptions } from "../../src/editor/ask/brief";

it("a request for options is recognised and reaches each designer as one piece", () => {
  for (const [ask, brief] of [
    ["Three options for a jazz night poster", "a jazz night poster"],
    ["give me some ideas for my bakery's menu", "my bakery's menu"],
    ["Can you show me 3 different versions of a launch banner, dark", "a launch banner, dark"],
    ["Options: summer sale flyer", "summer sale flyer"],
  ] as const) {
    expect(wantsOptions(ask)).toBe(true);
    expect(subject(ask)).toBe(brief);
  }
  expect(wantsOptions("Make the title bigger")).toBe(false);
  expect(subject("A poster with two options for lunch")).toBe(
    "A poster with two options for lunch",
  );
});
