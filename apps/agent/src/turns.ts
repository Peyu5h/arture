import { getToolName, isToolUIPart, type UIMessage } from "ai";

const KEEP = 2;
const PICTURES = new Set(["look", "find_photos"]);

// pictures cost tokens on every later step, and an old view of the page misleads,
// so only the newest few go back to the model
export function freshPictures(messages: UIMessage[]): UIMessage[] {
  let seen = 0;
  return messages
    .toReversed()
    .map((m) => ({
      ...m,
      parts: m.parts
        .toReversed()
        .map((p) => {
          if (!isToolUIPart(p) || p.state !== "output-available" || !PICTURES.has(getToolName(p)))
            return p;
          if (seen++ < KEEP) return p;
          const { image: _, ...facts } = p.output as Record<string, unknown>;
          return { ...p, output: facts } as typeof p;
        })
        .toReversed(),
    }))
    .toReversed();
}

// tool steps since the user last spoke
export function steps(messages: readonly UIMessage[]) {
  const from = messages.findLastIndex((m) => m.role === "user");
  return messages.slice(from + 1).reduce((n, m) => n + m.parts.filter(isToolUIPart).length, 0);
}

// tools an agent reaches for when a request is more than a small edit
const BIG = new Set(["load_skill", "show_plan", "design_kit", "find_photos", "look"]);

// true once the agent itself has treated the current request as design work
export function isBigWork(messages: readonly UIMessage[]) {
  const from = messages.findLastIndex((m) => m.role === "user");
  return messages
    .slice(from + 1)
    .some((m) => m.parts.some((p) => isToolUIPart(p) && BIG.has(getToolName(p))));
}
