import { applyOps, type Engine, lint, type OpError } from "@arture/engine";
import { OpBatch } from "@arture/schema";
import { z } from "zod";
import { needsApproval } from "./approval";
import {
  bent,
  fitText,
  type Host,
  hug,
  type Measure,
  measured,
  plainWeight,
  prepare,
} from "./prepare";
import { secondTry } from "./retry";

export function issuesOf(engine: Engine, pageId: string, measure?: Measure) {
  return lint(engine.store, pageId, measure)
    .slice(0, 10)
    .map(({ id, kind, severity, message }) => ({
      id,
      // a person may want a page half bare; an agent that leaves one has not finished it
      severity: kind === "bare" ? "error" : severity,
      message,
    }));
}

// the pages a set of layers is on, in the order of the design; the open one when there are none
export function pagesOf(engine: Engine, ids: Iterable<string>, open: string) {
  const on = new Set([...ids].map((id) => engine.store.absolute(id).page?.id));
  const pages = engine.store.pages().flatMap((p) => (on.has(p.id) ? [p.id] : []));
  return pages.length ? pages : [open];
}

const Partial = z.object({ ops: z.array(z.unknown()) });
type Raw = { op?: string; id?: string; ids?: string[]; with?: string[] };
// lining up goes by the letters, so it waits for the typefaces that finish has loaded
const waits = (raw: unknown) => ["align", "distribute"].includes((raw as Raw | null)?.op ?? "");

// applies an apply_ops batch while the model is still writing it: every op before the last is
// complete, so it lands on the canvas at once; all of it is one undo step. deletes and bulk
// batches never stream, they wait for approval
export function liveBatch(engine: Engine, pageId: string, { measure, photo, mine }: Host = {}) {
  const ids: Record<string, string> = {};
  const errors: OpError[] = [];
  const touched = new Set<string>();
  const fits = new Set<string>();
  const arcs = new Set<string>();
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
      const op = tries.settle(p.op);
      const { id: name = "", ids: lined = [], with: along = [] } = raw as Raw;
      // text set straight again needs a new box as much as text that is bent
      if (bent(engine, ids[name] ?? name)) arcs.add(ids[name] ?? name);
      const r = applyOps(engine, { label: "live", ops: [op] }, { origin: "ai", ids, measure });
      tries.note(raw, r.applied > 0);
      applied += r.applied;
      for (const e of r.errors) errors.push({ ...e, index: done + i });
      if (!r.applied) continue;
      for (const x of [lined, along].flat()) touched.add(ids[x] ?? x);
      const id = ids[name] ?? name;
      if (!engine.store.has(id)) continue;
      touched.add(id);
      plainWeight(engine, id);
      if (bent(engine, id)) arcs.add(id);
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
      const { ops } = p.data;
      const stop = ops.findIndex(waits);
      run(ops.slice(done, Math.max(done, stop < 0 ? ops.length - 1 : stop)));
    },
    cancel,
    finish(input: unknown) {
      const b = OpBatch.safeParse(input);
      if (!b.success) {
        cancel();
        return { ok: false as const, error: b.error.message };
      }
      // the first fit may have measured a stand-in while the typeface was still loading
      if (measure) for (const id of fits) fitText(engine, id, measure);
      run(b.data.ops.slice(done));
      if (measure) hug(engine, arcs, measure);
      engine.history.endGroup();
      tries.close();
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
        issues: pagesOf(engine, touched, pageId).flatMap((p) => issuesOf(engine, p, measure)),
      };
    },
  };
}
