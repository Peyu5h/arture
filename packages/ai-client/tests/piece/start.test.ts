import { describe, expect, test } from "vitest";
import { leftOver, startPrompt } from "../../src/piece";

const phone = { id: "n1", name: "Phone", words: "संपर्क ९८७६५ ४३२१०" };
const line = { id: "n2", name: "Invitation", words: "Come and celebrate" };

describe("a request that begins from a finished design", () => {
  test("the agent hears what is a sample and what they gave", () => {
    const facts = { names: "Clara & Theo", date: "20 September" };
    const said = startPrompt("Garden wedding", { kind: "wedding", facts }, [phone, line]);
    expect(said).toMatch(/"Garden wedding".*n1 Phone: "संपर्क.*n2 Invitation: "Come.*Clara & Theo/s);
    expect(startPrompt("Garden wedding", undefined, [line])).not.toMatch(/What they gave/);
  });

  test("a sample only its owner could know may not stay", () => {
    expect(leftOver(phone, "संपर्क ९८७६५ ४३२१०")).toBe(true);
    expect(leftOver(phone, "संपर्क ९८२०० ११२२३")).toBe(false);
    expect(leftOver({ ...line, name: "Address", words: "City Palace" }, "City Palace ")).toBe(true);
    // a greeting suits everyone
    expect(leftOver(line, line.words)).toBe(false);
  });
});
