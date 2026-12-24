import { applyOps, type Engine, lint, type OpError } from "@arture/engine";
import { OpBatch } from "@arture/schema";
import { z } from "zod";
import { needsApproval } from "./approval";
import { fitText, type Host, type Measure, measured, plainWeight, prepare } from "./prepare";
import { secondTry } from "./retry";

export function issuesOf(engine: Engine, pageId: string, measure?: Measure) {
  return lint(engine.store, pageId, measure)
    .slice(0, 10)
    .map(({ id, severity, message }) => ({ id, severity, message }));
}

const Partial = z.object({ ops: z.array(z.unknown()) });

// applies an apply_ops batch while the model is still writing it: every op before the last is
// complete, so it lands on the canvas at once; all of it is one undo step. deletes and bulk
// batches never stream, they wait for approval
export function liveBatch(engine: Engine, pageId: string, { measure, photo, mine }: Host = {}) {
  const ids: Record<string, string> = {};
  const errors: OpError[] = [];
  const touched = new Set<string>();
  const fits = new Set<string>();
  const tries = secondTry(engine, pageId, ids);
  let applied = 0;
  let done = 0;
  let started = false;
  let held = false;
  const run = (ops: unknown[]) => {
    if (!ops.length) return;
    if (!started) engine.history.beginGroup();
    started = true;
    for (const [i, raw] of ops.entries()) {
      const p = prepare(raw, photo);
      if (p.error !== undefined) {
        errors.push({ index: done + i, message: p.error });
        tries.note(raw, false);
        continue;
      }
      const r = applyOps(
        engine,
        { label: "live", ops: [tries.settle(p.op)] },
        { origin: "ai", ids },
      );
      tries.note(raw, r.applied > 0);
      applied += r.applied;
      for (const e of r.errors) errors.push({ ...e, index: done + i });
      const name = (raw as { id?: string }).id ?? "";
      const id = ids[name] ?? name;
      if (!r.applied || !engine.store.has(id)) continue;
      touched.add(id);
      for (const x of (raw as { with?: string[] }).with ?? []) touched.add(ids[x] ?? x);
      plainWeight(engine, id);
      if (!p.fit || !measure) continue;
      fits.add(id);
      fitText(engine, id, measure);
    }
    done += ops.length;
  };
  const cancel = () => {
    if (started) engine.history.undo();
    started = false;
    done = 0;
  };
  return {
    get ids(): Readonly<Record<string, string>> {
      return ids;
    },
    push(partial: unknown) {
      const p = Partial.safeParse(partial);
      if (held || !p.success) return;
      if (needsApproval("apply_ops", { label: "live", ops: p.data.ops }, mine)) {
        held = true;
        return cancel();
      }
      run(p.data.ops.slice(done, Math.max(done, p.data.ops.length - 1)));
    },
    cancel,
    finish(input: unknown) {
      const b = OpBatch.safeParse(input);
      if (!b.success) {
        cancel();
        return { ok: false as const, error: b.error.message };
      }
      run(b.data.ops.slice(done));
      // the first fit may have measured a stand-in while the typeface was still loading
      if (measure) for (const id of fits) fitText(engine, id, measure);
      engine.history.endGroup();
      tries.close();
      const created = Object.values(ids).filter((id) => id !== pageId);
      // a small addition is ready to nudge; a whole design is easier to judge without handles
      const design = created.length + (mine?.size ?? 0) > 3;
      if (created.length) engine.select(design ? [] : created);
      return {
        ok: errors.length === 0,
        applied,
        ids,
        errors,
        ...(errors.length > 0 &&
          applied > 0 && {
            next: "The other ops worked and are on the page. Send only the failed ones again, corrected, with the same ids.",
          }),
        // sizes as drawn, not as asked
        texts: measured(engine, touched, measure),
        issues: issuesOf(engine, pageId, measure),
      };
    },
  };
}
