import type { Script } from "./script-files";
import { call, streamed, text } from "./script-parts";

// "invent" tries something that is not true, "check" looks it over, "name X" sets the name,
// "point <id> <n> <text>" writes one point, and anything else adds a summary
export const resumeStep: Script = (ask, last) => {
  if (last) {
    const refused = JSON.stringify(last.output).includes("was not given");
    return text(
      refused ? "I left that out: you did not tell me. (offline model)" : "Done. (offline model)",
    );
  }
  const edit = (label: string, ...edits: object[]) => streamed("edit_resume", { label, edits });
  if (/\bcheck\b/i.test(ask)) return call("check_resume", {});
  const [, name] = ask.match(/^name (.+)$/) ?? [];
  if (name) return edit("Set the name", { do: "person", set: { name } });
  const [, id, n, words] = ask.match(/^point (\S+) (\d+) (.+)$/) ?? [];
  if (id) return edit("Write a point", { do: "point", id, n: Number(n), text: words });
  const made = /\binvent\b/i.test(ask)
    ? "Raised sales by 47% at Globex Corporation."
    : "Keeps things in order and people in the know.";
  return edit("Write a summary", {
    do: "part",
    kind: "summary",
    title: "Summary",
    text: made,
    at: 1,
  });
};
