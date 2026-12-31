import { openWork } from "../src/open-work";
import { nextStep } from "../src/script";

// what the scripted model answers to a request about a file, or to what its tool brought back
export const step = (kind: string, ask: string, done?: string, value: object = { ok: true }) =>
  nextStep([
    { role: "system", content: openWork({ kind, doc: "the file" }).system },
    { role: "user", content: [{ type: "text", text: ask }] },
    ...(done
      ? [
          {
            role: "tool" as const,
            content: [
              {
                type: "tool-result" as const,
                toolCallId: "c",
                toolName: done,
                output: { type: "json" as const, value: value as Record<string, string> },
              },
            ],
          },
        ]
      : []),
  ]);

// the tool it calls, and with what
export function asked(...args: Parameters<typeof step>) {
  const p = step(...args).find((s) => s.type === "tool-call");
  return { name: p?.toolName, input: JSON.parse(p?.input ?? "null") };
}
