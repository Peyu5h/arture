import type { ModelEnv } from "@arture/ai-client/models";
import { z } from "zod";

// ten hours of sound a day for the whole site, and two an hour for one person
const PIECES = { day: 300, hour: 60 };
const MOST_BYTES = 10 * 1024 * 1024;
const HEADER = 44;
const BYTES_A_SECOND = 32_000;

type Service = { url: string; headers: Record<string, string>; model: string };
type Heard = { text: string; words: { text: string; from: number; to: number }[] };

// AI_ROLE_SPEECH: azure:<deployment> | groq:<model> | mock. as with the other roles only
// AI_LIVE=1 calls anyone; without the role there are no automatic captions
function service(env: ModelEnv): Service | "mock" | null {
  const { AI_ROLE_SPEECH: spec, AZURE_OPENAI_ENDPOINT: url, AZURE_OPENAI_API_KEY: key } = env;
  if (!spec) return null;
  if (spec === "mock" || env.AI_LIVE !== "1") return "mock";
  const [provider, ...rest] = spec.split(":");
  const model = rest.join(":");
  if (provider === "groq" && env.GROQ_API_KEY)
    return {
      url: "https://api.groq.com/openai/v1/audio/transcriptions",
      headers: { authorization: `Bearer ${env.GROQ_API_KEY}` },
      model,
    };
  if (provider === "azure" && url && key)
    return {
      url: `${url.replace(/\/+$/, "")}/openai/v1/audio/transcriptions?api-version=preview`,
      headers: { "api-key": key },
      model,
    };
  return null;
}

export const canHear = (env: ModelEnv) => service(env) !== null;

// 16 kHz mono wav and nothing else: a compressed file of this size could be hours long
function isSpeech(b: ArrayBuffer) {
  if (b.byteLength <= HEADER) return false;
  const v = new DataView(b);
  return (
    v.getUint32(0) === 0x52494646 && // RIFF
    v.getUint32(8) === 0x57415645 && // WAVE
    v.getUint16(20, true) === 1 &&
    v.getUint16(22, true) === 1 &&
    v.getUint32(24, true) === BYTES_A_SECOND / 2 &&
    v.getUint16(34, true) === 16
  );
}

const Reply = z.object({
  text: z.string(),
  words: z.array(z.object({ word: z.string(), start: z.number(), end: z.number() })).default([]),
});

async function listen(audio: ArrayBuffer, { url, headers, model }: Service): Promise<Heard> {
  const form = new FormData();
  form.set("file", new File([audio], "speech.wav", { type: "audio/wav" }));
  form.set("model", model);
  form.set("temperature", "0");
  // word times come only with this format
  form.set("response_format", "verbose_json");
  form.set("timestamp_granularities[]", "word");
  const r = await fetch(url, {
    method: "POST",
    headers,
    body: form,
    signal: AbortSignal.timeout(90_000),
  });
  if (!r.ok) {
    console.warn(JSON.stringify({ speech: r.status, error: (await r.text()).slice(0, 200) }));
    throw new Error(`The speech service answered ${r.status}`);
  }
  const { text, words } = Reply.parse(await r.json());
  if (text.trim() && !words.length) throw new Error("The speech service sent no word times");
  return {
    text,
    words: words.flatMap((w) =>
      w.word.trim() ? { text: w.word.trim(), from: w.start, to: Math.max(w.start, w.end) } : [],
    ),
  };
}

// what tests hear: a word every 0.4 seconds for as long as the sound is
function scripted(audio: ArrayBuffer): Heard {
  const said = "Scripted words, not speech. They are here for tests.".split(" ");
  const long = (audio.byteLength - HEADER) / BYTES_A_SECOND;
  const heard = Array.from(
    { length: Math.max(1, Math.floor(long / 0.4)) },
    (_, i) => said[i % said.length]!,
  );
  return {
    text: heard.join(" "),
    words: heard.map((w, i) => ({
      text: w.replace(/\W/g, ""),
      from: i * 0.4,
      to: i * 0.4 + 0.3,
    })),
  };
}

export interface Counts {
  take(max: number): Promise<boolean>;
  takeHourly(max: number): Promise<boolean>;
}

const no = (error: string, status: number) => Response.json({ ok: false, error }, { status });

// one piece of sound to words, in seconds from its start
export async function transcribe(
  req: Request,
  env: ModelEnv,
  mine: Counts,
  site: Counts,
): Promise<Response> {
  const to = service(env);
  if (!to) return no("Automatic captions are not set up", 503);
  if (Number(req.headers.get("content-length")) > MOST_BYTES) return no("Too much sound", 413);
  const audio = await req.arrayBuffer();
  if (audio.byteLength > MOST_BYTES) return no("Too much sound", 413);
  if (!isSpeech(audio)) return no("Send 16 kHz mono wav", 415);
  if (!(await mine.takeHourly(PIECES.hour)))
    return no("That is as much as can be captioned in an hour. Try again later.", 429);
  if (!(await site.take(PIECES.day)))
    return no("Automatic captions are used up for today. They are back tomorrow.", 429);
  try {
    return Response.json({
      ok: true,
      ...(to === "mock" ? scripted(audio) : await listen(audio, to)),
    });
  } catch (e) {
    // a failing service is an answer: the panel offers another try
    return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) });
  }
}
