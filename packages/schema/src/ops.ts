import { z } from "zod";
import { NODE_TYPES, type NodeType } from "./node";

export const TEXT_ROLES = ["display", "h1", "h2", "h3", "body", "caption", "button"] as const;

export const ColorRef = z
  .string()
  .regex(/^(#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?|brand\.[a-z0-9_-]+|auto)$/)
  .describe("hex like #111111, a brand token like brand.primary, or auto for contrast-safe text");

const Place = z.union([
  z.enum(["first", "last"]),
  z.object({ after: z.string() }),
  z.object({ before: z.string() }),
]);
export const Position = Place.describe("where among siblings; default last (top of z-order)");

// the agent pays for this schema on every call, so what ids, props and places mean is said once in
// its tool, not per field
const Props = z.looseObject({});
const Id = z.string().refine((id) => id.length > 0, "an id is missing");

export const CreateOp = z.object({
  op: z.literal("create"),
  id: Id,
  type: z.enum(NODE_TYPES as [NodeType, ...NodeType[]]),
  parentId: Id,
  at: Place.optional(),
  props: Props.default({}),
  textRole: z.enum(TEXT_ROLES).optional(),
  text: z.string().optional(),
});

export const UpdateOp = z.object({ op: z.literal("update"), id: Id, props: Props });
export const DeleteOp = z.object({ op: z.literal("delete"), id: Id });
export const MoveOp = z.object({
  op: z.literal("move"),
  id: Id,
  parentId: Id,
  at: Place.optional(),
});
export const ReorderOp = z.object({
  op: z.literal("reorder"),
  id: Id,
  to: z.union([
    z.enum(["front", "back", "forward", "backward"]),
    z.object({ after: z.string() }),
    z.object({ before: z.string() }),
  ]),
});
export const TextOp = z.object({
  op: z.literal("text"),
  id: Id,
  text: z.string(),
  role: z.enum(TEXT_ROLES).optional(),
  color: ColorRef.optional(),
});

export const ScaleOp = z.object({
  op: z.literal("scale"),
  id: Id,
  with: z.array(Id).max(60).default([]),
  by: z.number().min(0.05).max(20),
});

const Ids = z.array(Id).min(1);
export const AlignOp = z.object({
  op: z.literal("align"),
  ids: Ids,
  // "page", "selection" or a layer; one layer goes to the page and several to each other
  to: z.string().optional(),
  x: z.enum(["left", "center", "right"]).optional(),
  y: z.enum(["top", "middle", "bottom"]).optional(),
  margin: z.number().optional(),
});
export const DistributeOp = z.object({
  op: z.literal("distribute"),
  ids: Ids,
  axis: z.enum(["x", "y"]),
  gap: z.number().optional(),
});

export const Op = z.discriminatedUnion("op", [
  CreateOp,
  UpdateOp,
  DeleteOp,
  MoveOp,
  ReorderOp,
  TextOp,
  ScaleOp,
  AlignOp,
  DistributeOp,
]);

const MIDDLE = new Set<unknown>(["center", "centre", "middle"]);
// one layer under "id", or the other axis's word for the middle, must not fail a whole batch
function loosen(raw: unknown) {
  const { id, ...op } = (raw ?? {}) as Record<string, unknown>;
  if (op.op !== "align" && op.op !== "distribute") return raw;
  op.ids = [op.ids ?? id].flat();
  if (MIDDLE.has(op.x)) op.x = "center";
  if (MIDDLE.has(op.y)) op.y = "middle";
  if (op.axis === "horizontal") op.axis = "x";
  if (op.axis === "vertical") op.axis = "y";
  return op;
}

export const OpBatch = z.object({
  label: z.string().min(1).max(80),
  ops: z.array(z.preprocess(loosen, Op)).min(1).max(60),
});

export type Op = z.infer<typeof Op>;
export type AlignOp = z.infer<typeof AlignOp>;
export type DistributeOp = z.infer<typeof DistributeOp>;
export type OpBatch = z.infer<typeof OpBatch>;
export type Position = z.infer<typeof Position>;
export type TextRole = (typeof TEXT_ROLES)[number];

export function opBatchJsonSchema() {
  return z.toJSONSchema(OpBatch);
}
