import { BARRED, END, NOTE, type WriteAsk } from "@arture/ai-client/write";
import { z } from "zod";
import { agentFetch } from "@/editor/ask/draft-line";

const Config = z.object({ agentHost: z.string().nullable() });

export type Answer =
  | { kind: "text"; text: string }
  // a reply to the person that has no place in the page
  | { kind: "note"; text: string }
  | { kind: "failed"; error: string; again: boolean }
  | { kind: "stopped" };

const failed = (error: string, again = false): Answer => ({ kind: "failed", error, again });

// what the server said, in words that help
export function explain(status: number, said: string): Answer {
  if (status === 429 && /hour/.test(said))
    return failed("You have used up Arture's writing for this hour. Try again later.");
  if (status === 429)
    return failed("Arture has written all it can for today. It starts again tomorrow.");
  if (status === 401) return failed("Your session ran out. Reload the page and try again.");
  if (status === 404 || status === 503) return failed("Writing is not set up on this server yet.");
  return failed("Arture could not finish that one.", true);
}

export async function writeWith(
  docId: string,
  ask: WriteAsk,
  each: (text: string) => void,
  signal: AbortSignal,
): Promise<Answer> {
  try {
    const { agentHost: host } = Config.parse(await (await fetch("/api/config", { signal })).json());
    if (!host) return failed("Arture is not connected on this server.");
    const r = await agentFetch({ host, docId })("/write", {
      method: "POST",
      body: JSON.stringify(ask),
      signal,
    });
    if (!r.ok || !r.body) return explain(r.status, await r.text());
    const words = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let text = "";
    for (;;) {
      const { done, value = "" } = await words.read();
      text += value;
      if (done) break;
      if (!NOTE.startsWith(text.trimStart().slice(0, NOTE.length))) each(text.replace(END, ""));
    }
    if (text.endsWith(BARRED))
      return failed("Arture is not allowed to work on this text. Try a smaller part of it.");
    if (!text.endsWith(END)) return failed("The answer was cut off on its way.", true);
    const whole = text.slice(0, -END.length).trim();
    return whole.startsWith(NOTE)
      ? { kind: "note", text: whole.slice(NOTE.length).trim() }
      : { kind: "text", text: whole };
  } catch {
    if (signal.aborted) return { kind: "stopped" };
    return failed("Could not reach Arture. Check your connection.", true);
  }
}
