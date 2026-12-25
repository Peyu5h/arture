import { ReadDocResult, SYSTEM, tools, withDesign } from "@arture/ai-client/tools";
import { VideoBody, videoTools, withTimeline } from "@arture/ai-client/video-tools";
import { isToolUIPart, type ToolSet, type UIMessage } from "ai";

type Open = {
  video: boolean;
  system: string;
  with: ToolSet;
  blank: boolean;
  messages: UIMessage[];
};

// timelines of earlier requests are long and no longer true; the newest is in the prompt
function withoutOld(messages: UIMessage[]) {
  const now = messages.findLastIndex((m) => m.role === "user");
  return messages.map((m, i) =>
    i > now
      ? m
      : {
          ...m,
          parts: m.parts.map((p) => {
            if (!isToolUIPart(p) || p.state !== "output-available") return p;
            const { timeline: _, ...facts } = p.output as Record<string, unknown>;
            return { ...p, output: facts } as typeof p;
          }),
        },
  );
}

// what a request is about: the browser sends the open video or design along, which saves the
// round trip of reading it. it goes after the fixed prompt, so the cached prefix stays the same
export function openWork(body: Record<string, unknown> = {}, messages: UIMessage[] = []): Open {
  const video = VideoBody.safeParse(body).data;
  if (video)
    return {
      video: true,
      system: withTimeline(video.doc),
      with: videoTools,
      blank: false,
      messages: withoutOld(messages),
    };
  const doc = ReadDocResult.safeParse(body.doc).data;
  const system = doc ? withDesign(SYSTEM, doc) : SYSTEM;
  return { video: false, system, with: tools, blank: doc?.items.length === 0, messages };
}
