import { describe, expect, it } from "vitest";
import { applyOps, Engine } from "../src";

function p95(samples: number[]) {
  return samples.sort((a, b) => a - b)[Math.floor(samples.length * 0.95)]!;
}

describe("engine budgets", () => {
  const engine = new Engine();
  const page = engine.addPage(4000, 4000);
  const ops = Array.from({ length: 60 }, (_, i) => ({
    op: "create" as const,
    id: `tmp_${i}`,
    type: "rect" as const,
    parentId: page,
    props: { x: i * 10, y: i * 10 },
  }));
  for (let i = 0; i < 34; i++) applyOps(engine, { label: "seed", ops });

  it("single node update in a 2k node doc stays under 4ms p95", () => {
    const target = engine.store.childIds(page)[0]!;
    const samples: number[] = [];
    for (let i = 0; i < 200; i++) {
      const t = performance.now();
      applyOps(
        engine,
        { label: "move", ops: [{ op: "update", id: target, props: { x: i } }] },
        { origin: "local" },
      );
      samples.push(performance.now() - t);
    }
    expect(engine.store.childIds(page).length).toBeGreaterThan(2000);
    expect(p95(samples)).toBeLessThan(4);
  });
});
