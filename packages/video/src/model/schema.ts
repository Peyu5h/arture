import { Color } from "@arture/schema";
import { z } from "zod";
import { CaptionPlace, CaptionStyle, Words } from "../captions/style";
import { Effects } from "./effect";
import { Blend, Border, Crop } from "./frame";
import { Chroma, Look } from "./look";
import { Mask } from "./mask";
import { Ramp } from "./ramp";
import { motions, Side, shapeLook, textLook } from "./style";

// every time in the document is a whole number of project frames, so cuts never drift
export const Frame = z.number().int().min(0);
const Length = z.number().int().min(1);

export const PROJECT_ID = "project";

export const Project = z.object({
  id: z.literal(PROJECT_ID),
  type: z.literal("project"),
  w: z.number().int().min(16).max(7680),
  h: z.number().int().min(16).max(7680),
  fps: z.number().int().min(1).max(120).default(30),
  background: Color.default("#000000"),
  backdrop: z.enum(["color", "blur"]).default("color").describe("what bars show"),
  markers: z
    .array(z.object({ at: Frame, name: z.string().max(80).default("") }))
    .max(500)
    .default([]),
});

export const TrackKind = z.enum(["visual", "audio", "caption"]);

// visual tracks stack like layers: the last one is in front, and captions are in front of them all
export const Track = z.object({
  id: z.string(),
  type: z.literal("track"),
  kind: TrackKind,
  index: z.string(),
  muted: z.boolean().default(false),
  hidden: z.boolean().default(false),
  style: CaptionStyle.optional().describe("how every caption on a caption track looks"),
});

export const Speed = z.number().min(0.25).max(4);
// a piece cut from a changing speed can be faster or slower than a clip can be set to
const PieceSpeed = z.number().min(0.1).max(10);
// sound sped up more than this is only noise, so it is left out
export const HEARD_UP_TO = 2;

// a source file; the bytes stay on the device under `id`, never in the document
export const Asset = z.object({
  id: z.string(),
  type: z.literal("asset"),
  kind: z.enum(["video", "audio", "image"]),
  name: z.string(),
  mime: z.string(),
  bytes: z.number().int().min(0),
  // length of the source, zero for images
  seconds: z.number().min(0).default(0),
  w: z.number().int().min(0).default(0),
  h: z.number().int().min(0).default(0),
  sound: z.boolean().default(false),
  addedAt: z.number().default(0),
  // who made it and where it is from, for what came from a stock library
  // a part of another file written back to front, in its seconds
  backward: z.object({ of: z.string(), from: z.number().min(0), to: z.number().min(0) }).optional(),
  credit: z.object({ name: z.string(), url: z.url(), from: z.string() }).optional(),
});

export const TransitionType = z.enum([
  "crossfade",
  "fade-black",
  "slide",
  "push",
  "wipe",
  "zoom",
  "fade-white",
  "blur",
  "luma",
  "circle",
  "split",
  "clock",
  "whip",
  "page",
  "spin",
  "flip",
  "blinds",
  "tiles",
  "heart",
  "star",
  "glitch",
  "mosaic",
  "burn",
  "ripple",
  "shake",
  "rush",
]);
export const Transition = z.object({
  type: TransitionType,
  dur: Length.describe("centred on the cut"),
  from: Side.optional().describe("side the new clip comes from"),
});

const placed = {
  id: z.string(),
  trackId: z.string(),
  start: Frame.describe("first frame on the timeline"),
  dur: Length.describe("length in frames"),
  fadeIn: Frame.default(0).describe("frames to appear, sound included"),
  fadeOut: Frame.default(0).describe("frames to go, sound included"),
  group: z.string().max(40).optional().describe("clips of one group are moved together"),
};

export const Ease = z.enum(["linear", "in", "out", "in-out", "hold"]);
export const Key = z.object({
  at: z.number().int().describe("frames from the clip's start"),
  value: z.number(),
  ease: Ease.default("linear").describe("how it moves on to the next key"),
});
const keysOf = (value: z.ZodNumber) =>
  z
    .array(Key.extend({ value }))
    .min(1)
    .max(1000)
    // whoever wrote them, they are read in order with one for each time
    .overwrite((l) => [...new Map(l.map((k) => [k.at, k])).values()].sort((a, b) => a.at - b.at))
    .optional();

const range = {
  x: z.number(),
  y: z.number(),
  scale: z.number().min(0.01).max(20),
  rotation: z.number().min(-36000).max(36000),
  opacity: z.number().min(0).max(1),
  volume: z.number().min(0).max(2),
};
const lookKeys = {
  x: keysOf(range.x),
  y: keysOf(range.y),
  scale: keysOf(range.scale),
  rotation: keysOf(range.rotation),
  opacity: keysOf(range.opacity),
};
const soundKeys = { volume: keysOf(range.volume) };
const keys = <T extends z.ZodRawShape>(shape: T) =>
  z
    .strictObject(shape)
    .optional()
    .describe("values that change over time; a property with keys ignores its plain value");

const visual = {
  x: range.x.default(0).describe("px right of the frame's centre"),
  y: range.y.default(0).describe("px below the frame's centre"),
  scale: range.scale.default(1).describe("1 fits the whole picture in the frame"),
  rotation: range.rotation.default(0).describe("degrees clockwise"),
  opacity: range.opacity.default(1),
  blend: Blend.default("normal"),
  transition: Transition.optional().describe("from the clip before; only while the two touch"),
  ...motions,
};
const footage = {
  crop: Crop.optional().describe("0 to 1 cut off each side"),
  flipX: z.boolean().default(false).describe("mirrored"),
  flipY: z.boolean().default(false),
  look: Look.optional(),
  chroma: Chroma.optional(),
  effects: Effects.optional(),
  mask: Mask.optional(),
  radius: z.number().min(0).max(50).default(0).describe("percent of the short side"),
  border: Border.optional(),
  shadow: z.number().min(0).max(100).default(0),
};
const source = {
  asset: z.string(),
  in: z.number().min(0).default(0).describe("first frame used"),
  volume: range.volume.default(1),
};

export const VideoClip = z.object({
  ...placed,
  ...visual,
  ...footage,
  ...source,
  type: z.literal("video"),
  speed: PieceSpeed.default(1).describe("above 2 its sound is left out"),
  still: z.boolean().default(false),
  ramp: Ramp.optional(),
  keys: keys({ ...lookKeys, ...soundKeys }),
});
export const AudioClip = z.object({
  ...placed,
  ...source,
  type: z.literal("audio"),
  speed: Speed.default(1),
  keys: keys(soundKeys),
});
export const ImageClip = z.object({
  ...placed,
  ...visual,
  ...footage,
  type: z.literal("image"),
  asset: z.string(),
  // a sample picture waiting for footage, with what belongs in its place
  slot: z.string().max(80).optional(),
  keys: keys(lookKeys),
});
export const TextClip = z.object({
  ...placed,
  ...visual,
  type: z.literal("text"),
  keys: keys(lookKeys),
  text: z.string().max(2000),
  font: z.string().default("Geist"),
  weight: z.number().int().min(100).max(900).default(600),
  size: z.number().min(4).max(2000).default(96).describe("px at the project's size"),
  color: Color.default("#ffffff"),
  align: z.enum(["left", "center", "right"]).default("center"),
  w: z.number().min(16).max(7680).default(1200).describe("width lines wrap at, in px"),
  background: Color.optional().describe("a box behind the words"),
  ...textLook,
});
export const ShapeClip = z.object({
  ...placed,
  ...visual,
  type: z.literal("shape"),
  keys: keys(lookKeys),
  ...shapeLook,
});

export const CaptionClip = z.object({
  ...placed,
  type: z.literal("caption"),
  words: Words,
  speed: Speed.default(1).describe("how fast the words go by against how they were timed"),
  x: CaptionPlace.shape.x.optional().describe("only when this line sits apart from the others"),
  y: CaptionPlace.shape.y.optional(),
  keys: keys({}),
});

export const Clip = z.discriminatedUnion("type", [
  VideoClip,
  AudioClip,
  ImageClip,
  TextClip,
  ShapeClip,
  CaptionClip,
]);
export const Item = z.discriminatedUnion("type", [
  Project,
  Track,
  Asset,
  VideoClip,
  AudioClip,
  ImageClip,
  TextClip,
  ShapeClip,
  CaptionClip,
]);

export type Project = z.infer<typeof Project>;
export type TrackKind = z.infer<typeof TrackKind>;
export type Track = z.infer<typeof Track>;
export type Asset = z.infer<typeof Asset>;
export type Ease = z.infer<typeof Ease>;
export type Key = z.infer<typeof Key>;
export type TransitionType = z.infer<typeof TransitionType>;
export type Transition = z.infer<typeof Transition>;
export type Clip = z.infer<typeof Clip>;
export type ClipType = Clip["type"];
export type ClipOf<T extends ClipType> = Extract<Clip, { type: T }>;
export type VisualClip = Exclude<Clip, { type: "audio" | "caption" }>;
export type CaptionClip = ClipOf<"caption">;
export type Footage = ClipOf<"video"> | ClipOf<"image">;
export type Item = z.infer<typeof Item>;

export const isClip = (i: Item | undefined): i is Clip =>
  !!i && i.type !== "project" && i.type !== "track" && i.type !== "asset";
export const isVisual = (c: Clip): c is VisualClip => c.type !== "audio" && c.type !== "caption";
export const isFootage = (c: Clip | undefined): c is Footage =>
  c?.type === "video" || c?.type === "image";
export const kindOf = (type: ClipType): TrackKind =>
  type === "audio" || type === "caption" ? type : "visual";
export const endOf = (c: { start: number; dur: number }) => c.start + c.dur;

// a whole edit as plain data: what the player draws and the export worker is sent
export const Cut = z.object({
  project: Project,
  tracks: z.array(Track.extend({ clips: z.array(Clip) })),
  assets: z.record(z.string(), Asset),
});
export type Cut = z.infer<typeof Cut>;

// first frame after the last clip. captions left over past the footage do not make a film longer
export function endOfAll(clips: Iterable<Clip>) {
  let [end, said] = [0, 0];
  for (const c of clips)
    if (c.type === "caption") said = Math.max(said, endOf(c));
    else end = Math.max(end, endOf(c));
  return end || said;
}
export const lengthOf = (cut: Cut) => endOfAll(cut.tracks.flatMap((t) => t.clips));
