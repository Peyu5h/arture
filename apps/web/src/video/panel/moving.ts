import {
  type Clip,
  Clip as Clips,
  type Cut,
  type LoopType,
  type MotionType,
  PROJECT_ID,
  Project,
  type Side,
} from "@arture/video";
import { compose, type Picture } from "@arture/video/media";
import { type Paint, TILE } from "./tile";

type Way = { type: MotionType | LoopType; from?: Side };
const FPS = 60;
const FRAME = { w: TILE.w * 4, h: TILE.h * 4 };
// how long it stands still before or after, so the round can be read
const PAUSE = 0.9;
// a long loop is shown faster than it is
const MOST = 3;

// a picture, or a word where there is none, moving the way it would in the edit
export function moving(
  way: Partial<Record<"enter" | "exit" | "loop", Way>>,
  length: number,
  picture: Picture | null,
): { paint: Paint; seconds: number; rest: number } {
  const lasts = Math.min(MOST, length);
  const seconds = way.loop ? lasts : lasts + PAUSE;
  const dur = Math.round(seconds * FPS);
  const moves = Object.fromEntries(
    Object.entries(way).map(([k, w]) => [
      k,
      { type: w.type, dur: Math.round(lasts * FPS), ...(w.from && { from: w.from }) },
    ]),
  );
  const what = picture
    ? { type: "image", asset: "a", scale: 0.74 }
    : {
        type: "text",
        text: way.enter?.type === "count" || way.exit?.type === "count" ? "1,250" : "Hello",
        size: 280,
        weight: 700,
      };
  const clip: Clip = Clips.parse({ id: "c", trackId: "t", start: 0, dur, ...what, ...moves });
  const cut: Cut = {
    project: Project.parse({
      id: PROJECT_ID,
      type: "project",
      ...FRAME,
      fps: FPS,
      background: "#26282c",
    }),
    tracks: [
      {
        id: "t",
        type: "track",
        kind: "visual",
        index: "",
        muted: false,
        hidden: false,
        clips: [clip],
      },
    ],
    assets: {},
  };
  const paint: Paint = (ctx, at) => {
    const k = TILE.w / FRAME.w;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    compose(ctx, cut, Math.min(dur - 1, Math.floor(at * dur)), () => picture);
  };
  // somewhere in the middle of it, where it looks like itself
  const part = (0.38 * lasts) / seconds;
  return { paint, seconds, rest: way.loop ? 0.2 : way.exit ? 1 - part : part };
}
