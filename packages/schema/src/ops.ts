import { z } from "zod";
import { NODE_TYPES, type NodeType } from "./node";

export const TEXT_ROLES = ["display", "h1", "h2", "h3", "body", "caption", "button"] as const;

export const ColorRef = z
  .string()
  .regex(/^(#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?|brand\.[a-z0-9_-]+|auto)$/)
  .describe("hex like #111111, a brand token like brand.primary, or auto for contrast-safe text");

export const Position = z
  .union([
    z.enum(["first", "last"]),
    z.object({ after: z.string() }),
    z.object({ before: z.string() }),
  ])
  .describe("where among siblings; default last (top of z-order)");

const Props = z
  .record(z.string(), z.unknown())
  .describe("node props; geometry in parent-local px; omit to keep defaults");

// existing, or tmp_<name> for a node created in this batch; said once in the tool, not per field
const Id = z.string().min(1);

export const CreateOp = z.object({
  op: z.literal("create"),
  id: Id,
  type: z.enum(NODE_TYPES as [NodeType, ...NodeType[]]),
  parentId: Id,
  at: Position.optional(),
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
  at: Position.optional(),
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

export const Op = z.discriminatedUnion("op", [
  CreateOp,
  UpdateOp,
  DeleteOp,
  MoveOp,
  ReorderOp,
  TextOp,
  ScaleOp,
]);

export const OpBatch = z.object({
  label: z.string().min(1).max(80),
  ops: z.array(Op).min(1).max(60),
});

export type Op = z.infer<typeof Op>;
export type OpBatch = z.infer<typeof OpBatch>;
export type Position = z.infer<typeof Position>;
export type TextRole = (typeof TEXT_ROLES)[number];

export function opBatchJsonSchema() {
  return z.toJSONSchema(OpBatch);
}
