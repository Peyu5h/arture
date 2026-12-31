import { Answers } from "@arture/ai-client/ask";
import type { Script } from "./script-files";
import { call, json, streamed, text } from "./script-parts";

const PLAN = `## Before\n\n- [ ] Book the hall\n- [ ] Ask [name] for the keys\n\n| Day | What |\n| --- | --- |\n| Monday | Set up |\n| Friday | Doors open |`;

// asks when the message is a question, comments when it is to review, else writes at the top
export const docStep: Script = (ask, last) => {
  const write = (label: string, title: string, edits: object[]) =>
    streamed("edit_doc", { label, title, edits });
  if (last?.toolName === "ask_user") {
    const a = Answers.safeParse(json(last)).data?.answers[0]?.a ?? "Notes";
    const title = [a].flat().join(" ");
    return write("Write the page", title, [{ do: "insert", after: 0, text: PLAN }]);
  }
  if (last) return text("Done. (offline model)");
  if (ask.endsWith("?"))
    return call("ask_user", {
      questions: [{ q: "A page about what?", options: ["A plan", "Notes"] }],
    });
  if (/\breview\b/i.test(ask))
    return call("comment", { comments: [{ from: 2, words: "hall", text: "Which hall?" }] });
  if (/\bshort/i.test(ask))
    return streamed("edit_doc", {
      label: "Shorten the first line",
      edits: [{ do: "replace", from: 1, text: "We open the hall." }],
    });
  return write("Write a plan", ask.slice(0, 60), [{ do: "insert", after: 0, text: PLAN }]);
};
