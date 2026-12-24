import { expect, it } from "vitest";
import { pool } from "../../../src/editor/ask/deck/pool";

// jobs that end when the test says so
function desk() {
  const open = new Map<string, { done: () => void; fail: (e: Error) => void }>();
  const begun: string[] = [];
  const work = pool<string>(
    (job, signal) =>
      new Promise((done, fail) => {
        begun.push(job);
        open.set(job, { done, fail });
        signal.addEventListener("abort", () => done());
      }),
  );
  const states = () => [...work.get()].map(([id, w]) => `${id} ${w.state}`);
  return { work, open, begun, states };
}
const tick = () => new Promise((r) => setTimeout(r));

it("three draw at a time, in order, and the next begins as soon as one is done", async () => {
  const { work, open, begun, states } = desk();
  for (const j of ["1", "2", "3", "4", "5"]) work.add(j, j);
  expect(begun).toEqual(["1", "2", "3"]);
  open.get("2")!.done();
  await tick();
  expect(begun).toEqual(["1", "2", "3", "4"]);
  expect(states()).toEqual(["1 drawing", "2 done", "3 drawing", "4 drawing", "5 waiting"]);
});

it("one that fails holds up nobody and can be asked again", async () => {
  const { work, open, begun } = desk();
  for (const j of ["1", "2", "3", "4"]) work.add(j, j);
  open.get("1")!.fail(new Error("busy"));
  await tick();
  expect(work.get().get("1")).toMatchObject({ state: "failed", error: { message: "busy" } });
  expect(begun).toEqual(["1", "2", "3", "4"]);
  for (const j of ["2", "3", "4"]) open.get(j)!.done();
  await tick();
  expect(work.busy()).toBe(false);
  work.add("1", "1");
  expect(work.get().get("1")!.state).toBe("drawing");
  // asked twice is drawn once
  work.add("1", "1");
  expect(begun).toHaveLength(5);
});

it("a stop reaches those at work and those waiting, and leaves what is done", async () => {
  const { work, open, begun, states } = desk();
  for (const j of ["1", "2", "3", "4", "5"]) work.add(j, j);
  open.get("1")!.done();
  await tick();
  await work.stop();
  expect(states()).toEqual(["1 done"]);
  expect(begun).toHaveLength(4);
  work.add("5", "5");
  expect(states()).toEqual(["1 done", "5 drawing"]);
});
