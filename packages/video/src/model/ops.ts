import { Position } from "@arture/schema";
import { z } from "zod";
import { CAPTION_OPS } from "../captions/ops";
import { CLIP_OPS } from "./clip-ops";
import { Asset, Frame, Speed, TrackKind } from "./schema";

const Id = z
  .string()
  .min(1)
  .describe("existing id, or tmp_<name> for something made in this batch");
const Tmp = z
  .string()
  .regex(/^tmp_/)
  .describe("tmp_<name>, to refer to the new item later in this batch");
const Props = z.record(z.string(), z.unknown());

export const AddOp = z.object({
  op: z.literal("add"),
  as: Tmp.optional(),
  type: z.enum(["video", "audio", "image", "text", "shape"]),
  trackId: Id.optional().describe("omit to use the usual track for this kind of clip"),
  start: Frame.default(0),
  dur: z.number().int().min(1).optional().describe("omit for the source's own length"),
  insert: z.boolean().optional().describe("push later clips right to make room"),
  props: Props.default({}),
});
export const UpdateOp = z.object({
  op: z.literal("update"),
  id: Id,
  props: Props.describe("null removes an optional prop"),
});
export const MoveOp = z.object({
  op: z.literal("move"),
  id: Id,
  trackId: Id.optional(),
  start: Frame,
  insert: z.boolean().optional().describe("push later clips right to make room"),
});
export const TrimOp = z.object({
  op: z.literal("trim"),
  id: Id,
  edge: z.enum(["start", "end"]),
  to: z
    .number()
    .int()
    .describe(
      "timeline frame the edge moves to; stops at the source and at neighbours; below 0 only with ripple",
    ),
  ripple: z.boolean().optional().describe("later clips on the track follow the edge"),
});
export const SplitOp = z.object({
  op: z.literal("split"),
  id: Id,
  at: Frame,
  as: Tmp.optional(),
});
export const SpeedOp = z.object({
  op: z.literal("speed"),
  id: Id,
  speed: Speed.describe(
    "of a video, a sound or a caption; the clip gets shorter or longer to show the same part",
  ),
  ripple: z.boolean().optional().describe("later clips on the track follow its end"),
});
export const DeleteOp = z.object({
  op: z.literal("delete"),
  id: Id,
  ripple: z.boolean().optional().describe("close the gap it leaves"),
});
export const DuplicateOp = z.object({
  op: z.literal("duplicate"),
  id: Id,
  as: Tmp.optional(),
});
export const CloseGapOp = z.object({ op: z.literal("close_gap"), trackId: Id, at: Frame });
export const AddTrackOp = z.object({
  op: z.literal("add_track"),
  as: Tmp.optional(),
  kind: TrackKind.exclude(["caption"]),
  at: Position.optional(),
});
export const TrackOp = z.object({
  op: z.literal("track"),
  id: Id,
  props: z.object({ muted: z.boolean(), hidden: z.boolean() }).partial(),
});
export const MoveTrackOp = z.object({ op: z.literal("move_track"), id: Id, to: Position });
export const DeleteTrackOp = z.object({ op: z.literal("delete_track"), id: Id });
export const ProjectOp = z.object({ op: z.literal("project"), props: Props });
export const AddAssetOp = z.object({ op: z.literal("add_asset"), asset: Asset });
export const DeleteAssetOp = z.object({ op: z.literal("delete_asset"), id: Id });

export const TimelineOp = z.discriminatedUnion("op", [
  AddOp,
  UpdateOp,
  MoveOp,
  TrimOp,
  SplitOp,
  SpeedOp,
  DeleteOp,
  DuplicateOp,
  CloseGapOp,
  AddTrackOp,
  TrackOp,
  MoveTrackOp,
  DeleteTrackOp,
  ProjectOp,
  AddAssetOp,
  DeleteAssetOp,
  ...CLIP_OPS,
  ...CAPTION_OPS,
]);
export const TimelineBatch = z.object({
  label: z.string().min(1).max(80),
  ops: z.array(TimelineOp).min(1).max(500),
});

export type TimelineOp = z.infer<typeof TimelineOp>;
export type TimelineOpInput = z.input<typeof TimelineOp>;
export type TimelineBatch = z.infer<typeof TimelineBatch>;
