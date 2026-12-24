import { type Engine, scalePatches } from "@arture/engine";
import { type Node, OpBatch } from "@arture/schema";
import { drawThumbnail } from "../thumbnail";

// the page as it would look after a batch: deletes hidden, updates applied; creates are not shown
export function drawBatch(
  engine: Engine,
  pageId: string,
  canvas: HTMLCanvasElement,
  input: unknown,
  after: boolean,
) {
  const preview = new Map<string, Partial<Node>>();
  const b = OpBatch.safeParse(input);
  if (after && b.success)
    for (const o of b.data.ops) {
      if (o.op === "delete") preview.set(o.id, { visible: false });
      if (o.op === "update") preview.set(o.id, o.props as Partial<Node>);
      if (o.op === "scale")
        for (const [id, p] of scalePatches(engine.store, [o.id, ...o.with], o.by))
          preview.set(id, p as Partial<Node>);
    }
  drawThumbnail(engine, pageId, canvas, 240, preview);
}

export function describeBatch(engine: Engine, input: unknown) {
  const b = OpBatch.safeParse(input);
  if (!b.success) return "";
  const gone = b.data.ops.flatMap((o) => (o.op === "delete" ? [o.id] : []));
  const names = gone.map((id) => engine.store.get(id)?.name || "Layer");
  const n = (k: number) => `${k} layer${k === 1 ? "" : "s"}`;
  const rest = b.data.ops.length - gone.length;
  return [
    gone.length
      ? `Delete ${n(gone.length)}: ${names.slice(0, 4).join(", ")}${names.length > 4 ? "…" : ""}`
      : "",
    rest ? `${gone.length ? "and make" : "Make"} ${rest} other edit${rest === 1 ? "" : "s"}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}
