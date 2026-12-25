import { getToolName, isToolUIPart, type UIMessage } from "ai";

const KEEP = 2;
const PICTURES = new Set(["look", "edit_timeline", "find_photos", "edit_photo"]);
// a look at one layer says nothing about the page
const close = (p: object) => "output" in p && !!(p.output as { layer?: string } | null)?.layer;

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
        .flatMap((p): UIMessage["parts"] => {
          // one that came with the request
          if (p.type === "file") return seen++ < KEEP ? [p] : [];
          if (!isToolUIPart(p) || p.state !== "output-available" || !PICTURES.has(getToolName(p)))
            return [p];
          // most edits of a timeline show nothing new
          if (getToolName(p) === "edit_timeline" && !(p.output as { image?: string }).image)
            return [p];
          if (seen++ < KEEP) return [p];
          const { image: _, ...facts } = p.output as Record<string, unknown>;
          return [{ ...p, output: facts } as typeof p];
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

// has the agent used a tool since the user last spoke
export const called = (messages: readonly UIMessage[], tool: string) =>
  messages
    .slice(messages.findLastIndex((m) => m.role === "user") + 1)
    .some((m) => m.parts.some((p) => isToolUIPart(p) && getToolName(p) === tool));

// a design that was asked for without photos
const DRAWN =
  /\b(typograph\w*|lettering|(only|just) (type|text|words)|(type|text|words) only|illustrat\w*|draw(n|ing)?|geometric|abstract|shapes?|logo|icon|(no|without) (an? |any )?(photo|image|picture)s?)\b/i;
export const wantsDrawing = (messages: readonly UIMessage[]) =>
  messages
    .findLast((m) => m.role === "user")
    ?.parts.some((p) => p.type === "text" && DRAWN.test(p.text)) ?? false;

const DRAWS = new Set([
  "apply_ops",
  "draw_chart",
  "add_element",
  "apply_palette",
  "apply_fonts",
  "edit_photo",
]);
const LOOKS = 5;

// a design is finished only once a look at its last change finds nothing broken. after a few
// looks the agent may stop anyway
export function unfinished(messages: readonly UIMessage[]) {
  const from = messages.findLastIndex((m) => m.role === "user");
  const calls = messages.slice(from + 1).flatMap((m) => m.parts.filter(isToolUIPart));
  if (calls.at(-1)?.state !== "output-available") return false;
  const drew = calls.findLastIndex((p) => DRAWS.has(getToolName(p)));
  const looks = calls.filter((p) => getToolName(p) === "look" && !close(p));
  const last = looks.at(-1);
  if (drew < 0 || looks.length >= LOOKS) return false;
  if (!last || calls.indexOf(last) < drew) return true;
  const wrong = errorsIn(last);
  // a pass that mended nothing is the last one
  const before = looks.findLast((p) => calls.indexOf(p) < drew);
  const passed = calls.slice(before ? calls.indexOf(before) : drew).some((p) => mended(p));
  return wrong > 0 && !(before && passed && wrong >= errorsIn(before));
}
type Call = Extract<UIMessage["parts"][number], { state: string }>;
const outputOf = (p: object) => ("output" in p && p.output ? (p.output as object) : {});
const mended = (p: Call) =>
  isToolUIPart(p) && DRAWS.has(getToolName(p)) && (outputOf(p) as { ok?: boolean }).ok !== false;
const errorsIn = (p: Call) =>
  ((outputOf(p) as { issues?: { severity: string }[] }).issues ?? []).filter(
    (i) => i.severity === "error",
  ).length;

// calls that move an unfinished design no further
const IDLE = new Set(["read_doc", "show_plan", "load_skill", "ask_user"]);

// an agent that reads its page again and again is sent to look at it, or to fix what it saw, and
// one that saw something only a photo edit mends to that
export function nextTool(messages: readonly UIMessage[], again = false) {
  if (!unfinished(messages)) return "auto";
  const seen = messages.at(-1)?.parts.filter(isToolUIPart).at(-1);
  const { ok, issues = [] } = (seen?.output ?? {}) as { ok?: boolean; issues?: { fix?: string }[] };
  if (issues.some((i) => i.fix === "edit_photo"))
    return { type: "tool" as const, toolName: "edit_photo" as const };
  const all = messages.flatMap((m) => m.parts.filter(isToolUIPart));
  const pair = all.slice(-2);
  // looking closer once is worth it; twice, or after reading, would go on for ever
  if (pair.some(close) && pair.every((p) => close(p) || IDLE.has(getToolName(p))))
    return { type: "tool" as const, toolName: "apply_ops" as const };
  const calls = all.filter((p) => !close(p)).map((p) => getToolName(p));
  // a fix is looked at next: asked for just any tool, a model that thinks it is done finds none
  if (ok && calls.at(-1) === "apply_ops" && called(messages, "look"))
    return { type: "tool" as const, toolName: "look" as const };
  // nor does the page change by being looked at
  if (calls.at(-1) === "look" && calls.at(-2) === "look")
    return { type: "tool" as const, toolName: "apply_ops" as const };
  // sure that it is done, a model answers a must with nothing at all; the next time it may stop
  if (!IDLE.has(calls.at(-1)!)) return again ? "auto" : "required";
  const drew = calls.findLastIndex((name) => DRAWS.has(name));
  const toolName = drew > calls.lastIndexOf("look") ? ("look" as const) : ("apply_ops" as const);
  return { type: "tool" as const, toolName };
}

// tools an agent reaches for when a request is more than a small edit
const BIG = new Set(["load_skill", "show_plan", "design_kit", "find_photos", "look"]);

// true once the agent itself has treated the current request as design work
export function isBigWork(messages: readonly UIMessage[]) {
  const from = messages.findLastIndex((m) => m.role === "user");
  return messages
    .slice(from + 1)
    .some((m) => m.parts.some((p) => isToolUIPart(p) && BIG.has(getToolName(p)) && !close(p)));
}
