import { Color } from "@arture/schema";
import { z } from "zod";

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
});

export const TrackKind = z.enum(["visual", "audio"]);

// visual tracks stack like layers: the last one is in front
export const Track = z.object({
  id: z.string(),
  type: z.literal("track"),
  kind: TrackKind,
  index: z.string(),
  muted: z.boolean().default(false),
  hidden: z.boolean().default(false),
});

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
});

export const TransitionType = z.enum(["crossfade", "fade-black", "slide", "push", "wipe", "zoom"]);
export const Transition = z.object({
  type: TransitionType,
  dur: Length.describe("length in frames, centred on the cut"),
});

const placed = {
  id: z.string(),
  trackId: z.string(),
  start: Frame.describe("first frame on the timeline"),
  dur: Length.describe("length in frames"),
  fadeIn: Frame.default(0).describe("frames it takes to appear, sound included"),
  fadeOut: Frame.default(0).describe("frames it takes to go, sound included"),
};
const visual = {
  x: z.number().default(0).describe("centre, in px right of the frame's centre"),
  y: z.number().default(0).describe("centre, in px below the frame's centre"),
  scale: z.number().min(0.01).max(20).default(1).describe("1 fits the whole picture in the frame"),
  opacity: z.number().min(0).max(1).default(1),
  transition: Transition.optional().describe(
    "how the clip before gives way to this one; only while the two touch",
  ),
};
const source = {
  asset: z.string(),
  in: Frame.default(0).describe("first frame used from the source"),
  volume: z.number().min(0).max(2).default(1),
};

export const VideoClip = z.object({ ...placed, ...visual, ...source, type: z.literal("video") });
export const AudioClip = z.object({ ...placed, ...source, type: z.literal("audio") });
export const ImageClip = z.object({
  ...placed,
  ...visual,
  type: z.literal("image"),
  asset: z.string(),
});
export const TextClip = z.object({
  ...placed,
  ...visual,
  type: z.literal("text"),
  text: z.string().max(2000),
  font: z.string().default("Geist"),
  weight: z.number().int().min(100).max(900).default(600),
  size: z.number().min(4).max(2000).default(96).describe("px at the project's size"),
  color: Color.default("#ffffff"),
  align: z.enum(["left", "center", "right"]).default("center"),
  w: z.number().min(16).max(7680).default(1200).describe("width lines wrap at, in px"),
  background: Color.optional().describe("a box behind the words"),
});

export const Clip = z.discriminatedUnion("type", [VideoClip, AudioClip, ImageClip, TextClip]);
export const Item = z.discriminatedUnion("type", [
  Project,
  Track,
  Asset,
  VideoClip,
  AudioClip,
  ImageClip,
  TextClip,
]);

export type Project = z.infer<typeof Project>;
export type TrackKind = z.infer<typeof TrackKind>;
export type Track = z.infer<typeof Track>;
export type Asset = z.infer<typeof Asset>;
export type TransitionType = z.infer<typeof TransitionType>;
export type Transition = z.infer<typeof Transition>;
export type Clip = z.infer<typeof Clip>;
export type ClipType = Clip["type"];
export type ClipOf<T extends ClipType> = Extract<Clip, { type: T }>;
export type VisualClip = Exclude<Clip, { type: "audio" }>;
export type Item = z.infer<typeof Item>;

export const isClip = (i: Item | undefined): i is Clip =>
  !!i && i.type !== "project" && i.type !== "track" && i.type !== "asset";
export const isVisual = (c: Clip): c is VisualClip => c.type !== "audio";
export const kindOf = (type: ClipType): TrackKind => (type === "audio" ? "audio" : "visual");
export const endOf = (c: { start: number; dur: number }) => c.start + c.dur;

// a whole edit as plain data: what the player draws and the export worker is sent
export const Cut = z.object({
  project: Project,
  tracks: z.array(Track.extend({ clips: z.array(Clip) })),
  assets: z.record(z.string(), Asset),
});
export type Cut = z.infer<typeof Cut>;
