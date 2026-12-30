import { z } from "zod";
import { Place } from "./frame";
import { Ramp } from "./ramp";

const Id = z.string().min(1);
const As = z.string().regex(/^tmp_/).optional();

export const PlaceOp = z.object({
  op: z.literal("place"),
  id: Id,
  place: Place.describe(
    "fit shows all of it, fill leaves no bars, a side is half the frame, a corner is small",
  ),
});
export const TurnOp = z.object({
  op: z.literal("turn"),
  id: Id,
  degrees: z.union([z.literal(90), z.literal(180), z.literal(-90)]),
});
export const FreezeOp = z.object({
  op: z.literal("freeze"),
  id: Id,
  at: z.number().int().min(0).describe("holds that picture; the rest moves along"),
  dur: z.number().int().min(1),
  as: As,
});
export const DetachSoundOp = z.object({
  op: z.literal("detach_sound"),
  id: Id,
  as: As,
});
export const ReplaceOp = z.object({
  op: z.literal("replace"),
  id: Id,
  asset: z.string().min(1).describe("the file to show there instead"),
});
export const ReverseOp = z.object({
  op: z.literal("reverse"),
  id: Id,
  asset: Id.describe("the same footage back to front, or what that was made from"),
});
export const RampOp = z.object({
  op: z.literal("ramp"),
  id: Id,
  points: Ramp.nullable().describe("how fast along the way; null is one speed again"),
  ripple: z.boolean().optional(),
});
export const GroupOp = z.object({
  op: z.literal("group"),
  ids: z.array(Id).min(1).max(200),
});
export const UngroupOp = z.object({ op: z.literal("ungroup"), ids: z.array(Id).min(1).max(200) });
export const MarkerOp = z.object({
  op: z.literal("marker"),
  at: z.number().int().min(0),
  name: z.string().max(80).nullable().default("").describe("null removes it"),
});

export const CLIP_OPS = [
  PlaceOp,
  TurnOp,
  FreezeOp,
  DetachSoundOp,
  ReplaceOp,
  ReverseOp,
  RampOp,
  GroupOp,
  UngroupOp,
  MarkerOp,
] as const;
export const ClipOp = z.discriminatedUnion("op", CLIP_OPS);
export type ClipOp = z.infer<typeof ClipOp>;
const NAMES: ReadonlySet<string> = new Set(CLIP_OPS.map((o) => o.shape.op.value));
export const isClipOp = (op: { op: string }): op is ClipOp => NAMES.has(op.op);
