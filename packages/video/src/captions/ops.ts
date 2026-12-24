import { z } from "zod";
import { Words } from "./style";

const Id = z.string().min(1).describe("id of a caption");

export const CaptionLine = z.object({
  start: z.number().int().min(0),
  dur: z.number().int().min(1).optional().describe("omit to end with the last word"),
  text: z.string().max(5000).optional().describe("spread evenly over dur when there are no words"),
  words: Words.optional().describe("from and to in frames from this line's start"),
});
export const AddCaptionsOp = z.object({
  op: z.literal("add_captions"),
  lines: z.array(CaptionLine).min(1).max(5000),
  replace: z.boolean().optional().describe("instead of every caption there is now"),
  style: z.record(z.string(), z.unknown()).optional(),
});
export const CaptionStyleOp = z.object({
  op: z.literal("caption_style"),
  props: z.record(z.string(), z.unknown()).describe("look, font, size and so on, for all captions"),
});
export const EditCaptionOp = z.object({
  op: z.literal("edit_caption"),
  id: Id,
  text: z.string().min(1).max(5000).describe("words that stay the same keep their times"),
});
export const SplitCaptionOp = z.object({
  op: z.literal("split_caption"),
  id: Id,
  word: z.number().int().min(1).describe("number of the word the second line starts with, from 0"),
  as: z.string().regex(/^tmp_/).optional(),
});
export const JoinCaptionOp = z.object({
  op: z.literal("join_caption"),
  id: Id.describe("a caption to add to the end of the one before it"),
});
export const ReplaceInCaptionsOp = z.object({
  op: z.literal("replace_in_captions"),
  find: z.string().min(1).max(200),
  with: z.string().max(200),
  matchCase: z.boolean().optional(),
});
export const ShiftCaptionsOp = z.object({
  op: z.literal("shift_captions"),
  by: z.number().int().describe("frames later, or earlier below 0"),
  from: z.number().int().min(0).default(0).describe("only captions that start here or after"),
});
export const RemakeCaptionsOp = z.object({
  op: z.literal("remake_captions"),
  chars: z.number().int().min(1).max(200).describe("most letters in a line"),
});

export const CAPTION_OPS = [
  AddCaptionsOp,
  CaptionStyleOp,
  EditCaptionOp,
  SplitCaptionOp,
  JoinCaptionOp,
  ReplaceInCaptionsOp,
  ShiftCaptionsOp,
  RemakeCaptionsOp,
] as const;
export const CaptionOp = z.discriminatedUnion("op", CAPTION_OPS);
export type CaptionOp = z.infer<typeof CaptionOp>;
