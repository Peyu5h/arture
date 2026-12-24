import { APPROACH_IDS, APPROACHES } from "@arture/ai-client/approaches";
import { ReadDocResult, SYSTEM, withDesign } from "@arture/ai-client/tools";
import type { UIMessage } from "ai";
import { z } from "zod";

// one step of one designer; its page and tools live in the browser, which sends the whole
// conversation each time, so nothing is kept here
export const DraftRequest = z.object({
  approach: z.enum(APPROACH_IDS),
  doc: ReadDocResult,
  messages: z
    .array(
      z.custom<UIMessage>(
        (m) =>
          z.looseObject({ role: z.string(), parts: z.array(z.unknown()) }).safeParse(m).success,
      ),
    )
    .min(1)
    .max(4),
});
export type DraftRequest = z.infer<typeof DraftRequest>;

export function draftPrompt({ approach, doc }: DraftRequest) {
  const { label, start } = APPROACHES[approach];
  return withDesign(
    `${SYSTEM}

You are one of three designers answering this brief at the same time; the user picks one. Yours is the ${label.toLowerCase()} one. ${start}
Make exactly one finished design that fills this page. Never ask questions and never mention the other two.`,
    doc,
  );
}
