import { NOTE, REF, type WriteRequest } from "@arture/ai-client/write";

const mended = (s: string) =>
  s
    .replace(/\bteh\b/g, "the")
    .replace(/\bvery /g, "")
    .replace(/\bbig\b/g, "large");
const lines = (s: string, to: (line: string) => string) =>
  s
    .split("\n")
    .map((l) => (/\[\[keep/.test(l) || /^[|:\s-]*$/.test(l) ? l : to(l)))
    .join("\n");
// only the words, never the signs in front of them
const words = (s: string, to: (t: string) => string) =>
  lines(s, (l) => l.replace(/^(\W*)(.*)$/, (_, sign: string, t: string) => sign + to(t)));

const PAGE = `# Open evening

We open the workshop on [date] and expect [number of visitors].

## What happens

- [ ] Set up the benches
- [ ] Print the signs

| Time | What |
| --- | --- |
| 18:00 | Doors open |
| 19:00 | First tour |
`;

// what tests get to read: the same answer to the same request, by simple rules
export function scriptedWords(r: WriteRequest): string {
  const { task, text, instruction: say } = r;
  if (/\bquestion\b/.test(say)) return `${NOTE} That is a question, so I left the page as it is.`;
  if (/\bnew picture\b/.test(say)) return "Look at this.\n\n[[keep 9: Not there]]";
  if (/\btable\b/.test(say)) return "| Day | What |\n| --- | --- |\n| Monday | Clay |";
  if (/\bwithout pictures\b/.test(say)) return mended(text).replace(REF, "").trim();
  if (task === "shorter" || task === "summarise")
    return words(text, (t) => /^.*?[.!?](?= |$)/.exec(t)?.[0] ?? t);
  if (task === "translate") return words(text, (t) => t.toUpperCase());
  if (task === "longer") return `${text}\n\nThere is more to say about this.`;
  if (task === "draft" || task === "outline") return PAGE;
  if (task === "continue") return "And then the doors open.";
  if (task === "write") return `Here is what you asked for: ${say || "a line"}.`;
  if (task === "tone") return words(text, (t) => `Well, ${t}`);
  return mended(text);
}
