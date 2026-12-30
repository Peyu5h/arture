import { expect, it } from "vitest";
import { EffectType, isFootage, MOST_EFFECTS } from "../../src";
import { EFFECT_KINDS, EFFECTS, find } from "../../src/library";
import { project } from "../model/fixture";

it("offers every effect there is, once, in a group that is shown", () => {
  expect(EFFECTS.map((e) => e.id).sort()).toEqual([...EffectType.options].sort());
  expect(new Set(EFFECTS.map((e) => e.name)).size).toBe(EFFECTS.length);
  expect(new Set(EFFECTS.map((e) => e.group))).toEqual(new Set(EFFECT_KINDS));
  expect(find(EFFECTS, "retro")[0]?.id).toBe("tv");
});

it("lays several over a clip, each once, and takes them off again", () => {
  const { tl, run, add } = project();
  const id = add({ start: 0, dur: 60 });
  const put = (effects: unknown) => run({ op: "update", id, props: { effects } });
  const now = () => {
    const c = tl.store.clip(id);
    return isFootage(c) ? c.effects : null;
  };
  put([{ type: "glitch" }, { type: "grain", amount: 20 }, { type: "glitch", amount: 80 }]);
  expect(now()).toEqual([
    { type: "glitch", amount: 80 },
    { type: "grain", amount: 20 },
  ]);
  put(null);
  expect(now()).toBeUndefined();
  const many = EffectType.options.slice(0, MOST_EFFECTS + 1).map((type) => ({ type }));
  expect(put(many).errors).toHaveLength(1);
});
