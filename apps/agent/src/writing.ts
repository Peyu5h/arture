import { BARRED, END, WriteRequest } from "@arture/ai-client/write";
import { simulateReadableStream, streamText, type TextStreamPart, type ToolSet } from "ai";
import { type ModelEnv, type Role, resolveModel } from "./model";
import { scriptedWords } from "./script-write";
import type { Counts } from "./speech";
import { writePrompt } from "./write";

// a person who writes all day asks a few dozen times an hour; a script asks more
const MOST = { hour: 80, day: 3000 };

const sse = { "Content-Type": "text/event-stream" };
const bytes = (words: ReadableStream<string>) => words.pipeThrough(new TextEncoderStream());

// the words alone. cut off by its length or a fault, an answer goes out without its end
export const wordsOf = (task: string) =>
  new TransformStream<TextStreamPart<ToolSet>, string>({
    transform(part, out) {
      if (part.type === "text-delta") out.enqueue(part.text);
      if (part.type === "error")
        console.warn(JSON.stringify({ write: task, error: String(part.error).slice(0, 200) }));
      if (part.type !== "finish") return;
      if (part.finishReason === "stop") out.enqueue(END);
      if (part.finishReason === "content-filter") out.enqueue(BARRED);
    },
  });

// words for a page, sent while they are written
export async function write(
  json: unknown,
  env: ModelEnv,
  counts: { mine: Counts; site: Counts },
  // the small model rewrites poorly: it keeps the padding it should cut
  strong: () => Promise<Role>,
  signal?: AbortSignal,
): Promise<Response> {
  const r = WriteRequest.safeParse(json).data;
  if (!r) return new Response("bad write request", { status: 400 });
  if (!(await counts.mine.takeHourly(MOST.hour)))
    return new Response("writing limit for this hour", { status: 429 });
  if (!(await counts.site.take(MOST.day)))
    return new Response("writing limit for today", { status: 429 });
  const role = r.task === "fix" ? "worker" : await strong();
  const resolved = resolveModel(role, env);
  if (!resolved.ok) return new Response(resolved.error, { status: 503 });
  if (resolved.id === "mock") {
    const chunks = [...scriptedWords(r).split(/(?<=\s)/), END];
    const stream = simulateReadableStream({ chunks, chunkDelayInMs: 12 });
    return new Response(bytes(stream), { headers: sse });
  }
  const { stream } = streamText({
    model: resolved.model,
    ...writePrompt(r),
    reasoning: "low",
    maxOutputTokens: 12_000,
    ...(signal && { abortSignal: signal }),
    onStepFinish: ({ usage, finishReason }) =>
      console.log(
        JSON.stringify({
          write: r.task,
          model: resolved.id,
          in: usage.inputTokens,
          out: usage.outputTokens,
          cached: usage.inputTokenDetails?.cacheReadTokens,
          end: finishReason,
        }),
      ),
  });
  return new Response(bytes(stream.pipeThrough(wordsOf(r.task))), { headers: sse });
}
