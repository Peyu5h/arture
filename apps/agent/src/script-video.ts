import type { LanguageModelV4StreamPart } from "@ai-sdk/provider";
import { Answers } from "@arture/ai-client/ask";
import { z } from "zod";
import { call, type results, streamed, text } from "./script-parts";

type Result = ReturnType<typeof results>[number];
const Found = z.object({
  clips: z.array(z.object({ pauses: z.array(z.tuple([z.number(), z.number()])).default([]) })),
});
const json = (r: Result) => (r.output.type === "json" ? r.output.value : null);

// asks when the message is a question, else cuts pauses, fades music or puts the words on screen
export function videoStep(
  system: string,
  ask: string,
  last: Result | undefined,
): LanguageModelV4StreamPart[] {
  const edit = (label: string, ...ops: object[]) => streamed("edit_timeline", { label, ops });
  const title = (words: string) =>
    edit("Add a title", {
      op: "add",
      type: "text",
      start: 0,
      dur: 3,
      props: { text: words.slice(0, 60), size: 90, enter: { type: "rise", dur: 0.5 } },
    });
  if (!last) {
    if (ask.endsWith("?"))
      return call("ask_user", {
        questions: [{ q: "What should it say?", options: ["Day one", "The harbour"] }],
      });
    if (/\bpauses?\b/i.test(ask)) return call("find_silences", {});
    const song = system.match(/^ {2}(\S+) audio /m)?.[1];
    if (/\bfade\b/i.test(ask) && song)
      return edit("Fade the music out", { op: "update", id: song, props: { fadeOut: 2 } });
    return title(ask);
  }
  if (last.toolName === "ask_user")
    return title([Answers.safeParse(json(last)).data?.answers[0]?.a ?? "Title"].flat().join(" "));
  if (last.toolName === "find_silences") {
    const ranges = Found.safeParse(json(last)).data?.clips.flatMap((c) => c.pauses) ?? [];
    if (!ranges.length) return text("There are no pauses to cut.");
    return edit("Cut the pauses", { op: "cut", ranges });
  }
  if (last.toolName === "edit_timeline") return call("look", {});
  return text("Done. This is the offline model, so it only knows a few edits.");
}
