import { factsPrompt, PieceBrief } from "@arture/ai-client/piece";
import { piecePrompt, startsWithPhoto } from "@arture/ai-client/piece-prompt";
import { ReadDocResult, SYSTEM, tools, withDesign } from "@arture/ai-client/tools";
import { VideoBody, videoTools, withTimeline } from "@arture/ai-client/video-tools";
import { isToolUIPart, type ToolSet, type UIMessage } from "ai";

type Open = {
  video: boolean;
  system: string;
  with: ToolSet;
  blank: boolean;
  // a new piece of a known kind, and whether it begins with a photo
  photo?: boolean;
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
  const blank = doc?.items.length === 0;
  const design = (system: string) => (doc ? withDesign(system, doc) : system);
  const piece = blank && PieceBrief.safeParse(body.piece).data;
  if (!piece) return { video: false, system: design(SYSTEM), with: tools, blank, messages };
  const asked = saidLast(messages);
  const system = design(`${SYSTEM}\n\n${piecePrompt(piece, asked, doc.page)}`);
  const photo = startsWithPhoto(piece, asked);
  return { video: false, system, with: tools, blank, photo, messages };
}

const saidLast = (messages: UIMessage[]) =>
  messages
    .findLast((m) => m.role === "user")
    ?.parts.map((p) => (p.type === "text" ? p.text : ""))
    .join(" ") ?? "";

// what somebody filled in stays in the conversation, so later requests know it too
export function factsPart(p: { type: string; data?: unknown }) {
  const piece = p.type === "data-facts" && PieceBrief.safeParse(p.data).data;
  const text = piece && factsPrompt(piece);
  return text ? { type: "text" as const, text } : undefined;
}
