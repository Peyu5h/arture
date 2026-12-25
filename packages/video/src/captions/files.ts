import type { Line } from "./lines";
import type { Word } from "./style";
import { shiftWords, shown, spread, textOf, wordsOf } from "./words";

// 00:01:02,500  1:02.5  00:00:01:12 is not one of them
const TIME = String.raw`(?:(\d+):)?(\d{1,2}):(\d{1,2})(?:[.,](\d{1,3}))?`;
const TIMING = new RegExp(String.raw`^\s*${TIME}\s*-{1,2}>\s*${TIME}(?:\s.*)?$`);
const STAMP = new RegExp(`<${TIME}>`);
const seconds = ([h, m, s, part]: (string | undefined)[]) =>
  Number(h ?? 0) * 3600 + Number(m) * 60 + Number(s) + Number(`0.${part ?? 0}`);

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  nbsp: " ",
  quot: '"',
  apos: "'",
  "#39": "'",
  lrm: "",
  rlm: "",
};
const bare = (s: string) =>
  s
    // styling from either format, and from the ones people convert from; "2 < 3" stays
    .replace(/<\/?[a-z][^>]*>|<\/>|\{\\[^}]*\}/gi, "")
    .replace(/\\[Nnh]/g, " ")
    .replace(/&(#?\w+);/g, (all, name) => ENTITIES[name] ?? all);

interface Cue {
  from: number;
  to: number;
  // stretches of text with the second each starts at, when the file says so
  parts: { text: string; at: number | null }[];
}

// srt and vtt alike: whatever is not a time or the text under one is passed over
function cuesIn(text: string) {
  const rows = text
    .replace(/^\ufeff/, "")
    .replace(/\r\n?/g, "\n")
    .split("\n");
  const cues: Cue[] = [];
  let open: { cue: Cue; rows: string[] } | null = null;
  const close = () => {
    if (!open) return;
    const pieces = open.rows.join("\n").split(STAMP);
    for (let i = 0; i < pieces.length; i += 5)
      open.cue.parts.push({
        text: bare(pieces[i]!),
        at: i ? seconds(pieces.slice(i - 4, i)) : null,
      });
    cues.push(open.cue);
    open = null;
  };
  for (const row of rows) {
    const time = TIMING.exec(row);
    if (time) {
      // the number of this cue, when no empty line came before it
      if (open && /^\s*\d+\s*$/.test(open.rows.at(-1) ?? "")) open.rows.pop();
      close();
      const cue = { from: seconds(time.slice(1, 5)), to: seconds(time.slice(5, 9)), parts: [] };
      open = { cue, rows: [] };
    } else if (!row.trim()) close();
    else open?.rows.push(row);
  }
  close();
  return cues.sort((a, b) => a.from - b.from);
}

const UNKNOWN = 2;

export function readSubtitles(
  text: string,
  fps: number,
): { ok: true; lines: Line[] } | { ok: false; error: string } {
  const lines: Line[] = [];
  for (const { from, to, parts } of cuesIn(text)) {
    const start = Math.round(from * fps);
    // a cue that ends before it begins still has something to say
    const end = Math.max(start + 1, Math.round((to > from ? to : from + UNKNOWN) * fps));
    const last = lines.at(-1);
    if (last?.start !== start && last) last.dur = Math.min(last.dur, start - last.start);
    const words = parts.flatMap((p, i): Word[] => {
      const a = p.at === null ? start : p.at * fps;
      const b = parts[i + 1]?.at;
      const until = b === undefined || b === null ? end : b * fps;
      return spread(wordsOf(p.text), [[a, Math.max(a, until)]]);
    });
    if (!words.length) continue;
    // two people at the same moment share a line
    if (last?.start === start) {
      const both = [...last.words, ...words].map((w) => w.text);
      last.dur = Math.max(last.dur, end - start);
      last.words = spread(both, [[0, last.dur]]);
    } else lines.push({ start, dur: end - start, words: shiftWords(words, -start) });
  }
  return lines.length
    ? { ok: true, lines }
    : { ok: false, error: "There are no timed lines in this file." };
}

function time(frame: number, fps: number, dot: string) {
  const ms = Math.round((frame / fps) * 1000);
  const two = (n: number) => String(Math.floor(n)).padStart(2, "0");
  const clock = [ms / 3_600_000, (ms / 60_000) % 60, (ms / 1000) % 60].map(two).join(":");
  return `${clock}${dot}${String(ms % 1000).padStart(3, "0")}`;
}

export type SubtitleKind = "srt" | "vtt";
// vtt also carries when each word is said
export function writeSubtitles(kind: SubtitleKind, lines: readonly Line[], fps: number) {
  const vtt = kind === "vtt";
  const dot = vtt ? "." : ",";
  const cues = lines.flatMap((l) => {
    const words = shown(l);
    if (!words.length) return [];
    const safe = words.map(({ text }) =>
      vtt ? text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") : text,
    );
    const said = words.map((w, i) => ({
      text: vtt && i ? `<${time(l.start + w.from, fps, dot)}>${safe[i]}` : safe[i]!,
    }));
    const span = `${time(l.start, fps, dot)} --> ${time(l.start + l.dur, fps, dot)}`;
    return [`${span}\n${textOf(said)}`];
  });
  return vtt
    ? `WEBVTT\n\n${cues.join("\n\n")}\n`
    : `${cues.map((c, i) => `${i + 1}\n${c}`).join("\n\n")}\n`;
}
