import { isTmpId, MOST_OPS, type Node, Node as NodeSchema, type Op, OpBatch } from "@arture/schema";
import { alignPatches, distributePatches } from "./align";
import type { Engine, Origin } from "./engine";
import type { Ctx } from "./ground";
import { backgroundOf, DEFAULT_STYLE, resolveColor, roleRun, type StyleContext } from "./resolve";
import { scalePatches } from "./scale";
import { expandProps, tidy } from "./shorthand";
import { replaceText } from "./text-runs";

export interface OpError {
  index: number;
  message: string;
}

export interface ApplyResult {
  applied: number;
  errors: OpError[];
  ids: Record<string, string>;
}

const CONTAINERS = new Set(["page", "frame", "group"]);
const FROZEN_KEYS = new Set(["id", "type", "parentId", "index"]);

type Step = { ok: true } | { ok: false; error: string };

export function applyOps(
  engine: Engine,
  input: unknown,
  // ids carries tmp ids across batches that stream in as parts of one change
  opts: {
    origin?: Origin;
    style?: StyleContext;
    ids?: Record<string, string>;
    // a canvas to measure words on, so text lines up by its letters rather than its box
    measure?: Ctx | undefined;
  } = {},
): ApplyResult {
  const parsed = OpBatch.safeParse(input);
  if (!parsed.success) {
    return { applied: 0, errors: [{ index: -1, message: parsed.error.message }], ids: {} };
  }
  const style = opts.style ?? DEFAULT_STYLE;
  const ids = opts.ids ?? {};
  const errors: OpError[] = [];
  let applied = 0;
  const resolveId = (id: string) => ids[id] ?? (isTmpId(id) ? undefined : id);

  engine.transact(() => {
    parsed.data.ops.forEach((op, index) => {
      const r = applyOne(engine, op, style, ids, resolveId, opts.measure);
      if (r.ok) applied++;
      else errors.push({ index, message: r.error });
    });
  }, opts.origin ?? "ai");

  return { applied, errors, ids };
}

// a long change, such as new colours over a rich page, goes in as many batches and undoes as one
export function applyAll(
  engine: Engine,
  { label, ops }: { label: string; ops: readonly unknown[] },
  opts: Parameters<typeof applyOps>[2] = {},
): ApplyResult {
  const all: ApplyResult = { applied: 0, errors: [], ids: opts.ids ?? {} };
  engine.transact(() => {
    for (let i = 0; i < ops.length; i += MOST_OPS) {
      const part = { label, ops: ops.slice(i, i + MOST_OPS) };
      const r = applyOps(engine, part, { ...opts, ids: all.ids });
      all.applied += r.applied;
      all.errors.push(...r.errors.map((e) => ({ ...e, index: e.index + i })));
    }
  }, opts.origin ?? "ai");
  return all;
}

function applyOne(
  engine: Engine,
  op: Op,
  style: StyleContext,
  ids: Record<string, string>,
  resolveId: (id: string) => string | undefined,
  measure?: Ctx,
): Step {
  const store = engine.store;
  // a place beside a layer made earlier in the same batch
  const beside = <T>(at: T) =>
    (at && typeof at === "object"
      ? Object.fromEntries(Object.entries(at).map(([k, x]) => [k, resolveId(x) ?? x]))
      : at) as T;
  if (op.op === "create") {
    if (isTmpId(op.id) && ids[op.id])
      return { ok: false, error: `${op.id} already created in this batch` };
    if (!isTmpId(op.id) && store.has(op.id))
      return { ok: false, error: `id ${op.id} exists; use tmp_ ids for new nodes` };
    if (op.type === "page") return createPage(engine, { ...op, at: beside(op.at) }, ids);
    const parentId = resolveId(op.parentId);
    const parent = parentId ? store.get(parentId) : undefined;
    if (!parent || !CONTAINERS.has(parent.type))
      return { ok: false, error: `parent ${op.parentId} is not an existing page, frame or group` };
    const id = isTmpId(op.id) ? engine.newId() : op.id;
    const { color: ink, fill, ...rest } = tidy(op.type, op.props);
    const props: Record<string, unknown> = { ...rest };
    const draft: Record<string, unknown> = {
      x: 0,
      y: 0,
      w: 200,
      h: 100,
      ...rest,
      id,
      type: op.type,
      parentId: parent.id,
      index: engine.indexFor(parent.id, beside(op.at)),
    };
    if (op.type === "text") {
      // text colour may be a role or "auto", so it is settled here rather than by expandProps
      const color = resolveColor(String(ink ?? fill ?? "auto"), style, backgroundOf(parent));
      if (!color.ok) return { ok: false, error: color.error };
      draft.runs ??= [roleRun(op.textRole ?? "body", op.text ?? "Text", color.color, style)];
    } else Object.assign(props, { color: ink, fill });
    // the defaults first, then the props exactly as an update would take them
    const base = NodeSchema.safeParse(draft);
    if (!base.success) return { ok: false, error: `invalid ${op.type}: ${issues(base.error)}` };
    const r = withProps(base.data, props);
    if (!r.ok) return { ok: false, error: `invalid ${op.type}: ${r.error}` };
    engine.writeNode(r.node);
    ids[op.id] = id;
    return { ok: true };
  }

  if (op.op === "align" || op.op === "distribute") {
    const ids = op.ids.map((x) => resolveId(x) ?? x);
    const r =
      op.op === "align"
        ? alignPatches(store, { ...op, ids, to: op.to && (resolveId(op.to) ?? op.to) }, measure)
        : distributePatches(store, { ...op, ids }, measure);
    if (!r.ok) return r;
    for (const [x, patch] of r.patches) engine.patchNode(x, patch);
    return { ok: true };
  }

  const id = resolveId(op.id);
  const node = id ? store.get(id) : undefined;
  if (!node) return { ok: false, error: `node ${op.id} does not exist` };
  if (node.locked && !(op.op === "update" && Object.keys(op.props).every((k) => k === "locked"))) {
    return { ok: false, error: `node ${op.id} is locked` };
  }

  switch (op.op) {
    case "update": {
      const bad = Object.keys(op.props).filter((k) => FROZEN_KEYS.has(k));
      if (bad.length)
        return { ok: false, error: `cannot update ${bad.join(", ")}; use move or reorder` };
      const r = withProps(node, op.props);
      if (!r.ok) return r;
      engine.patchNode(node.id, r.props);
      return { ok: true };
    }
    case "scale": {
      const all = [op.id, ...op.with].map(resolveId);
      const nodes = all.flatMap((x) => (x && store.get(x)) || []);
      if (nodes.length < all.length || nodes.some((n) => n.parentId !== node.parentId || n.locked))
        return { ok: false, error: "scale takes unlocked layers that share a parent" };
      if (node.type === "page") return { ok: false, error: "scale takes layers, not the page" };
      const ids = nodes.map((n) => n.id);
      for (const [x, patch] of scalePatches(store, ids, op.by)) engine.patchNode(x, patch);
      return { ok: true };
    }
    case "delete":
      if (node.type !== "page") engine.removeNode(node.id);
      else if (!engine.removePage(node.id))
        return { ok: false, error: "a design keeps at least one page" };
      return { ok: true };
    case "move": {
      const parentId = resolveId(op.parentId);
      const parent = parentId ? store.get(parentId) : undefined;
      if (!parent || !CONTAINERS.has(parent.type))
        return { ok: false, error: `parent ${op.parentId} is not a container` };
      if (parent.id === node.id || store.isAncestor(node.id, parent.id))
        return { ok: false, error: "move would create a cycle" };
      engine.patchNode(node.id, {
        parentId: parent.id,
        index: engine.indexFor(parent.id, beside(op.at)),
      });
      return { ok: true };
    }
    case "reorder":
      engine.patchNode(node.id, { index: reorderIndex(engine, node, beside(op.to)) });
      return { ok: true };
    case "text": {
      if (node.type !== "text") return { ok: false, error: `${op.id} is ${node.type}, not text` };
      const runs = replaceText(node.runs, op.text);
      // new words keep their look; "auto" is what a model sends when it has no colour in mind
      if (!op.color || op.color === "auto") {
        engine.patchNode(node.id, { runs });
        return { ok: true };
      }
      const parent = node.parentId ? store.get(node.parentId) : undefined;
      const c = resolveColor(op.color, style, backgroundOf(parent));
      if (!c.ok) return { ok: false, error: c.error };
      engine.patchNode(node.id, { runs: runs.map((r) => ({ ...r, color: c.color })) });
      return { ok: true };
    }
  }
}

// a new page takes after the last one in whatever the op leaves out
function createPage(
  engine: Engine,
  op: Extract<Op, { op: "create" }>,
  ids: Record<string, string>,
): Step {
  const last = engine.store.pages().at(-1);
  const id = engine.addPage(last?.w ?? 1080, last?.h ?? 1080, last?.background);
  const { x: _, y: __, ...props } = op.props;
  const r = withProps(engine.store.get(id)!, props);
  if (!r.ok) {
    engine.removeNode(id);
    return { ok: false, error: `invalid page: ${r.error}` };
  }
  engine.patchNode(id, { ...r.props, ...(op.at && { index: engine.indexFor(null, op.at) }) });
  ids[op.id] = id;
  return { ok: true };
}

function reorderIndex(engine: Engine, node: Node, to: Extract<Op, { op: "reorder" }>["to"]) {
  if (typeof to === "object") return engine.indexFor(node.parentId, to);
  const siblings = engine.store.childIds(node.parentId).filter((s) => s !== node.id);
  const pos = engine.store.childIds(node.parentId).indexOf(node.id);
  if (to === "front") return engine.indexFor(node.parentId, "last");
  if (to === "back") return engine.indexFor(node.parentId, "first");
  if (to === "forward") {
    const next = siblings[pos];
    return next ? engine.indexFor(node.parentId, { after: next }) : node.index;
  }
  const prev = siblings[pos - 2];
  return prev
    ? engine.indexFor(node.parentId, { after: prev })
    : engine.indexFor(node.parentId, "first");
}

const issues = (e: { issues: { path: PropertyKey[]; message: string }[] }) =>
  e.issues
    .map((i) =>
      `${i.path.join(".")} ${i.message}`.replace(
        /Invalid input: .*received undefined/,
        "is missing",
      ),
    )
    .join("; ");

// props as a model writes them, expanded and checked against the node's schema; the schema
// drops keys it does not know, so those are named instead of reported as a silent success
function withProps(node: Node, raw: Record<string, unknown>) {
  const props = expandProps(node, raw);
  const merged = NodeSchema.safeParse({ ...node, ...props });
  if (!merged.success) return { ok: false as const, error: issues(merged.error) };
  const unknown = Object.keys(props).filter((k) => !(k in merged.data));
  if (unknown.length)
    return { ok: false as const, error: `unknown prop ${unknown.join(", ")} for a ${node.type}` };
  return { ok: true as const, node: merged.data, props };
}
