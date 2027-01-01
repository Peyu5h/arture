import { made } from "@arture/pdf/write";
import { startersOf } from "@arture/templates/starters";
import { expect, it } from "vitest";
import { FILES } from "@/pdf/starters";

it("has a file behind every name of the library", () => {
  const names = startersOf("pdf").map((s) => s.id);
  expect(names.toSorted()).toEqual(Object.keys(FILES).toSorted());
});

it.each(Object.entries(FILES))("%s can be made, in words anybody can read", async (_, spec) => {
  expect((await made(spec)).length).toBeGreaterThan(1000);
  expect(JSON.stringify(spec)).not.toMatch(/[—–]|lorem/i);
});
