import { expect, it } from "vitest";
import { COMMANDS } from "@/photo/commands";

it("has one action for each name", () => {
  const ids = COMMANDS.map((c) => c.id);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
});
