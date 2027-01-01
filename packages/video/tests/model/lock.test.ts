import { expect, it } from "vitest";
import { project } from "./fixture";

it("keeps a locked track as it is, until it is unlocked", () => {
  const { tl, run, add, show } = project();
  add();
  const was = show();
  const lock = (locked: boolean) => run({ op: "track", id: "video-1", props: { locked } });
  tl.select(["n1"]);
  lock(true);
  const tries = [
    { op: "move", id: "n1", start: 50 },
    { op: "delete", id: "n1" },
    { op: "add", type: "video", trackId: "video-1", start: 600, props: { asset: "v" } },
  ] as const;
  for (const op of tries) expect(run(op).errors[0]?.message).toContain("locked");
  expect(show()).toEqual(was);
  tl.select(["n1"]);
  expect(tl.selected).toEqual([]);
  lock(false);
  expect(run({ op: "delete", id: "n1" }).errors).toEqual([]);
});
