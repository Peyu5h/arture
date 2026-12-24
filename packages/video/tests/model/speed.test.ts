import { describe, expect, it } from "vitest";
import { sourceAt, timelineAt } from "../../src";
import { segments, sourceKey } from "../../src/media/mix";
import { type Pcm, PcmReader, RATE } from "../../src/media/pcm";
import { project } from "./fixture";

const take = (tl: ReturnType<typeof project>["tl"], id: string) => {
  const c = tl.store.clip(id)!;
  if (c.type !== "video") throw new Error("not a video");
  return c;
};

describe("source frames on the timeline", () => {
  it("map both ways at any speed", () => {
    for (const speed of [0.25, 1, 1.5, 4]) {
      const c = { in: 30, start: 100, speed };
      expect(sourceAt(c, 100)).toBe(30);
      expect(sourceAt(c, 120)).toBe(30 + 20 * speed);
      expect(timelineAt(c, sourceAt(c, 137))).toBeCloseTo(137, 9);
    }
  });
});

describe("changing speed", () => {
  it("shows the same part in less or more time, and comes back", () => {
    const { run, add, show } = project();
    const id = add({ dur: 100, props: { asset: "v", in: 40 } });
    const at = (speed: number) => {
      run({ op: "speed", id, speed });
      return show()[0];
    };
    expect([at(2), at(0.5), at(4), at(1)]).toEqual([
      `${id} 0+50@40`,
      `${id} 0+200@40`,
      `${id} 0+25@40`,
      `${id} 0+100@40`,
    ]);
  });

  it("pushes later clips along, or stops at them", () => {
    const { run, add, show } = project();
    const a = add({ dur: 100 });
    const b = add({ dur: 50 });
    run({ op: "speed", id: a, speed: 0.5 });
    expect(show()).toEqual([`${a} 0+100@0`, `${b} 100+50@0`]);
    run({ op: "speed", id: a, speed: 1 }, { op: "trim", id: a, edge: "end", to: 100 });
    run({ op: "speed", id: a, speed: 2, ripple: true });
    expect(show()).toEqual([`${a} 0+50@0`, `${b} 50+50@0`]);
  });

  it("never runs past the source, whatever is trimmed or split after", () => {
    const { tl, run, add, show } = project();
    const id = add({ start: 200 });
    run({ op: "speed", id, speed: 1.5 });
    expect(show()).toEqual([`${id} 200+200@0`]);
    const r = run({ op: "split", id, at: 251, as: "tmp_b" });
    const [a, b] = [take(tl, id), take(tl, r.ids.tmp_b!)];
    expect(b.in).toBe(76.5);
    // both halves are still one take, so one decoder and one sound run through the cut
    expect(sourceKey(a)).toBe(sourceKey(b));
    expect(segments(tl.store.cut())).toHaveLength(1);
    run({ op: "trim", id: b.id, edge: "end", to: 9999 });
    expect(take(tl, b.id).dur).toBe(149);
    run({ op: "delete", id }, { op: "trim", id: b.id, edge: "start", to: 0 });
    expect(take(tl, b.id)).toMatchObject({ start: 200, dur: 200, in: 0 });
  });

  it("keeps keys on the same moments of the picture", () => {
    const { tl, run, add } = project();
    const keys = {
      x: [
        { at: 20, value: 1 },
        { at: 80, value: 2 },
      ],
    };
    const id = add({ dur: 100, props: { asset: "v", keys } });
    run({ op: "speed", id, speed: 2 });
    expect(take(tl, id).keys!.x!.map((k) => k.at)).toEqual([10, 40]);
    expect(tl.history.undo()).not.toBeNull();
    expect(take(tl, id)).toMatchObject({ speed: 1, dur: 100 });
  });

  it("is only for video", () => {
    const { run, add } = project();
    const id = add({ type: "text", props: { text: "Hi" } });
    expect(run({ op: "speed", id, speed: 2 }).errors[0]!.message).toContain("only video");
    const v = add();
    const r = run({ op: "update", id: v, props: { speed: 2 } });
    expect(r.errors[0]!.message).toContain("speed");
  });

  it("can be given when a clip is added", () => {
    const { add, show } = project();
    add({ props: { asset: "v", in: 100, speed: 2 } });
    expect(show()).toEqual(["n1 0+100@100"]);
    expect(() => add({ dur: 200, props: { asset: "v", speed: 2 } })).toThrow("asks for 400");
  });
});

describe("the sound of a faster clip", () => {
  it("is read from the right place at its speed, and left out above twice", () => {
    const { tl, run, add } = project();
    const id = add({ start: 30, dur: 100, props: { asset: "v", in: 60 } });
    run({ op: "speed", id, speed: 2 });
    expect(segments(tl.store.cut())).toMatchObject([
      { start: 30 * 1600, end: 80 * 1600, offset: 0, speed: 2 },
    ]);
    run({ op: "speed", id, speed: 3 });
    expect(segments(tl.store.cut())).toEqual([]);
  });

  it("covers twice the source in the same time", async () => {
    const ramp = async function* (from: number): AsyncGenerator<Pcm> {
      for (let s = Math.floor((from * RATE) / 1024) * 1024; s < RATE * 4; s += 1024) {
        const p = Float32Array.from({ length: 1024 }, (_, i) => (s + i) / RATE);
        yield { timestamp: s / RATE, rate: RATE, planes: [p, p] };
      }
    };
    for (const speed of [0.5, 2]) {
      const r = new PcmReader(ramp, speed);
      for (const from of [4800, 9600, 60_000]) {
        const [l] = await r.read(from, 4800);
        expect(l[0]).toBeCloseTo((from / RATE) * speed, 4);
        expect(l[4799]).toBeCloseTo(((from + 4799) / RATE) * speed, 4);
      }
    }
  });
});
