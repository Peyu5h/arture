import { toast } from "@arture/ui";
import {
  type Line,
  lengthOf,
  makeLines,
  punctuated,
  spread,
  usualChars,
  usualStyle,
  type Word,
  wordsOf,
} from "@arture/video";
import { hear, pieces, soundSpans, wav } from "@arture/video/media";
import { z } from "zod";
import { agentTicket } from "@/editor/ask/ticket";
import type { Session } from "../session";
import { putCaptions } from "./files";

// small enough to send over a slow line, long enough for a model to hear what is meant
const PIECE = 120;
type Made = { ok: true; lines: Line[] } | { ok: false; error: string };
export interface Watch {
  signal: AbortSignal;
  // 0 to 1
  onPart: (part: number) => void;
}

const Config = z.object({ agentHost: z.string().nullable() });
const Ready = z.object({ ready: z.boolean() });
const Heard = z.discriminatedUnion("ok", [
  z.object({
    ok: z.literal(true),
    text: z.string(),
    words: z.array(
      z.object({ text: z.string().min(1).max(200), from: z.number(), to: z.number() }),
    ),
  }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);

// where speech is turned into words, or null when that is not set up here
export async function speechUrl(): Promise<string | null> {
  try {
    const { agentHost } = Config.parse(await (await fetch("/api/config")).json());
    if (!agentHost) return null;
    const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(agentHost);
    const url = `${local ? "http" : "https"}://${agentHost}/transcribe`;
    return Ready.parse(await (await fetch(url)).json()).ready ? url : null;
  } catch {
    return null;
  }
}

async function send(url: string, body: ArrayBuffer, signal: AbortSignal) {
  const q = new URLSearchParams(await agentTicket());
  const r = await fetch(`${url}?${q}`, {
    method: "POST",
    headers: { "content-type": "audio/wav" },
    body,
    signal,
  });
  const reply = Heard.safeParse(await r.json().catch(() => null));
  return reply.success
    ? { ...reply.data, again: r.ok }
    : { ok: false as const, error: `The answer could not be read (${r.status})`, again: true };
}

const linesOf = (session: Session, words: readonly Word[]) => {
  const { project } = session.tl.store;
  const style = session.cut().tracks.find((t) => t.style)?.style ?? usualStyle(project);
  return makeLines(words, { chars: usualChars(project, style), fps: project.fps });
};

function heardIn(session: Session, { signal, onPart }: Watch) {
  const cut = session.tl.store.cut();
  const seconds = lengthOf(cut) / cut.project.fps;
  const sound = hear(cut, (id) => session.pool.sound(id), signal);
  return { seconds, sound, done: (at: number) => onPart(Math.min(1, at / seconds)) };
}

// everything said in the edit as caption lines, a piece of sound at a time
export async function transcribed(session: Session, url: string, watch: Watch): Promise<Made> {
  const { fps } = session.tl.store.project;
  const { sound, done } = heardIn(session, watch);
  const words: Word[] = [];
  for await (const { from, samples } of pieces(sound, PIECE)) {
    const body = wav(samples);
    let r = await send(url, body, watch.signal);
    // a long film should not be lost to one dropped answer
    if (!r.ok && r.again) {
      await new Promise((go) => setTimeout(go, 2000));
      watch.signal.throwIfAborted();
      r = await send(url, body, watch.signal);
    }
    if (!r.ok) return r;
    const at = (s: number) => (from + s) * fps;
    words.push(
      ...punctuated(
        r.text,
        r.words.map((w) => ({ text: w.text, from: at(w.from), to: at(w.to) })),
      ),
    );
    done(from + samples.length / 16_000);
  }
  return words.length
    ? { ok: true, lines: linesOf(session, words) }
    : { ok: false, error: "No speech was found in this edit." };
}

// typed words laid over the parts of the edit that have sound
export async function placed(session: Session, text: string, watch: Watch): Promise<Made> {
  const texts = wordsOf(text).filter(Boolean);
  if (!texts.length) return { ok: false, error: "There are no words to place." };
  const { fps } = session.tl.store.project;
  const { seconds, sound, done } = heardIn(session, watch);
  let at = 0;
  const counted = async function* () {
    for await (const part of sound) {
      yield part;
      done(++at);
    }
  };
  const spans = await soundSpans(counted());
  // nothing to go by: over the whole film, or at the pace of speech when there is none
  if (!spans.length) spans.push([0, seconds || texts.length / 2.5]);
  const words = spread(
    texts,
    spans.map(([a, b]) => [a * fps, b * fps] as const),
  );
  return { ok: true, lines: linesOf(session, words) };
}

// makes captions from the sound; it goes on when the panel is closed, and ends with the session
export async function listen(session: Session, make: (w: Watch) => Promise<Made>) {
  const { signal, abort } = stopper();
  const show = (part: number | null) => {
    session.listening = part === null ? null : { part, stop: abort };
    session.changed();
  };
  show(0);
  let r: { ok: boolean; error?: string };
  try {
    const made = await make({ signal, onPart: show });
    r = made.ok ? putCaptions(session, made.lines) : made;
  } catch (e) {
    r = { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
  show(null);
  if (r.error && !signal.aborted) toast("Captions were not made", { description: r.error });
  return r.ok;
}

function stopper() {
  const c = new AbortController();
  return { signal: c.signal, abort: () => c.abort() };
}
