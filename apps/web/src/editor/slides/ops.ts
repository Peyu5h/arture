import type { Engine } from "@arture/engine";
import type { Transition } from "@arture/schema";
import { type Clip, createOps, hold, snapshot } from "../clipboard";
import { slidesOf } from "../present/deck";
import type { Viewport } from "../viewport";

// a batch takes 60 ops; more of them still make one undo step
function run(vp: Viewport, label: string, ops: unknown[]) {
  const { history } = vp.engine;
  const ids: Record<string, string> = {};
  history.beginGroup();
  for (let i = 0; i < ops.length; i += 60) vp.apply(label, ops.slice(i, i + 60), ids);
  history.endGroup();
  return ids;
}

export function addSlide(vp: Viewport, after: string) {
  const p = slidesOf(vp.engine).find((s) => s.id === after);
  if (p) vp.setPage(vp.engine.addPage(p.w, p.h, p.background, p.id));
}

// copies go after the last of them, and the first copy is opened
export function duplicateSlides(vp: Viewport, ids: string[]) {
  const { history } = vp.engine;
  history.beginGroup();
  let after = ids.at(-1);
  const made = ids.flatMap((id) => {
    after = vp.engine.duplicatePage(id, after) ?? after;
    return after ?? [];
  });
  history.endGroup();
  if (made[0]) vp.setPage(made[0]);
  return made;
}

export function removeSlides(vp: Viewport, ids: string[]) {
  const all = slidesOf(vp.engine).map((s) => s.id);
  // a deck keeps one slide
  const gone = ids.slice(0, all.length - 1);
  const last = all.indexOf(gone.at(-1) ?? "");
  const stays = (id: string) => !gone.includes(id);
  const next = all.slice(last + 1).find(stays) ?? all.findLast(stays);
  if (!gone.length || !next) return;
  if (gone.includes(vp.pageId)) vp.setPage(next);
  run(
    vp,
    gone.length > 1 ? "Delete slides" : "Delete slide",
    gone.map((id) => ({ op: "delete", id })),
  );
}

export function skipSlides(vp: Viewport, ids: string[], skipped: boolean) {
  run(
    vp,
    skipped ? "Hide slide" : "Show slide",
    ids.map((id) => ({ op: "update", id, props: { skipped: skipped || null } })),
  );
}

type Beside = { after: string } | { before: string };

export function moveSlides(vp: Viewport, ids: string[], to: Beside) {
  if (ids.includes("after" in to ? to.after : to.before)) return;
  run(
    vp,
    "Move slide",
    ids.map((id, i) => ({ op: "reorder", id, to: i ? { after: ids[i - 1] } : to })),
  );
}

// one place earlier or later; slides picked apart from each other come together
export function shiftSlides(vp: Viewport, ids: string[], by: 1 | -1) {
  const all = slidesOf(vp.engine).map((s) => s.id);
  const at = all.indexOf((by > 0 ? ids.at(-1) : ids[0]) ?? "") + by;
  const beside = all[at];
  if (beside) moveSlides(vp, ids, by > 0 ? { after: beside } : { before: beside });
}

export function setTransition(vp: Viewport, t: Transition | "none") {
  const transition = t === "none" ? null : t;
  run(
    vp,
    "Slide transition",
    slidesOf(vp.engine).map((s) => ({ op: "update", id: s.id, props: { transition } })),
  );
}

export function copySlides(engine: Engine, ids: string[]) {
  return hold(
    ids[0] ?? "",
    ids.flatMap((id) => snapshot(engine, id) ?? []),
  );
}

export function pasteSlides(vp: Viewport, roots: Clip["roots"], after: string) {
  const ops: unknown[] = [];
  let last = after;
  const made = roots.map((s) => {
    const first = ops.length;
    const id = createOps(s, "none", ops);
    Object.assign(ops[first] as object, { at: { after: last } });
    last = id;
    return id;
  });
  const ids = run(vp, made.length > 1 ? "Paste slides" : "Paste slide", ops);
  const page = made[0] && ids[made[0]];
  if (page) vp.setPage(page);
}
