import { ReadDocResult, SYSTEM, tools, withDesign } from "@arture/ai-client/tools";
import { VideoBody, videoTools, withTimeline } from "@arture/ai-client/video-tools";
import type { ToolSet } from "ai";

type Open = { video: boolean; system: string; with: ToolSet; blank: boolean };

// what a request is about: the browser sends the open video or design along, which saves the
// round trip of reading it. it goes after the fixed prompt, so the cached prefix stays the same
export function openWork(body: Record<string, unknown> = {}): Open {
  const video = VideoBody.safeParse(body).data;
  if (video)
    return { video: true, system: withTimeline(video.doc), with: videoTools, blank: false };
  const doc = ReadDocResult.safeParse(body.doc).data;
  const system = doc ? withDesign(SYSTEM, doc) : SYSTEM;
  return { video: false, system, with: tools, blank: doc?.items.length === 0 };
}
