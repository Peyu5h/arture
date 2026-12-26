import { expect, it } from "vitest";
import { withGroup } from "../../src";
import { project } from "./fixture";

it("a group is found whole, and its copies are a group of their own", () => {
  const { tl, run, add } = project();
  const one = (text: string, group?: string) =>
    add({ type: "text", dur: 30, props: { text, ...(group && { group }) } });
  const [a, b, c] = [one("a", "g"), one("b", "g"), one("c")];
  expect(withGroup(tl.store, [a])).toEqual([a, b]);
  expect(withGroup(tl.store, [c])).toEqual([c]);
  const r = run(
    { op: "duplicate", id: a, as: "tmp_a" },
    { op: "duplicate", id: b, as: "tmp_b" },
    { op: "duplicate", id: c, as: "tmp_c" },
  );
  const group = (id: string) => tl.store.clip(id)?.group;
  expect(group(r.ids.tmp_a!)).toBe(group(r.ids.tmp_b!));
  expect(group(r.ids.tmp_a!)).not.toBe("g");
  expect(group(r.ids.tmp_c!)).toBeUndefined();
});
