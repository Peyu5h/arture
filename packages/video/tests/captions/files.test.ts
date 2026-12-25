import { expect, test } from "vitest";
import { type Line, readSubtitles, textOf, writeSubtitles } from "../../src";

const FPS = 30;
const lines = (text: string) => {
  const r = readSubtitles(text, FPS);
  return r.ok ? r.lines : [];
};
// "start+dur text" for each line
const read = (text: string) => lines(text).map((l) => `${l.start}+${l.dur} ${textOf(l.words)}`);

test("an ordinary srt", () => {
  const text = `1
00:00:01,000 --> 00:00:02,500
Nobody tells you
how quiet it is

2
00:01:00,000 --> 00:01:02,000
the first morning
`;
  expect(read(text)).toEqual([
    "30+45 Nobody tells you how quiet it is",
    "1800+60 the first morning",
  ]);
});

test("a file from a windows program: a mark at the start, its line ends, none at the end", () => {
  expect(
    read(
      "\ufeff1\r\n00:00:01,000 --> 00:00:02,000\r\nOne\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nTwo",
    ),
  ).toEqual(["30+30 One", "90+30 Two"]);
  expect(read("1\r00:00:01,000 --> 00:00:02,000\rOld mac")).toEqual(["30+30 Old mac"]);
});

test("times without hours, with dots or commas, short parts and one figure", () => {
  expect(read("00:01.000 --> 00:02.000\nno hours")).toEqual(["30+30 no hours"]);
  expect(read("0:00:01.5 --> 0:00:02,50\nmixed")).toEqual(["45+30 mixed"]);
  expect(read("1:2 --> 1:3\nbare")).toEqual(["1860+30 bare"]);
  expect(read("100:00:00,000-->100:00:01,000\nlong")).toEqual(["10800000+30 long"]);
  expect(read("00:00:01,000 --> 00:00:02,000 X1:10 X2:200\nplaced")).toEqual(["30+30 placed"]);
});

test("a vtt with everything around the cues", () => {
  const text = `WEBVTT - A title

STYLE
::cue { color: red }

NOTE this is
not said

intro
00:01.000 --> 00:02.000 align:start position:10%
<v Ana><i>Hello</i> &amp; <c.loud>welcome</c>

00:03.000 --> 00:04.000
{\\an8}2 < 3 and <b>4 &gt; 3</b>
`;
  expect(read(text)).toEqual(["30+30 Hello & welcome", "90+30 2 < 3 and 4 > 3"]);
});

test("cues that overlap give way to the next, and ones at the same moment are joined", () => {
  const text = `1
00:00:02,000 --> 00:00:04,000
second
2
00:00:01,000 --> 00:00:03,000
first
3
00:00:02,000 --> 00:00:05,000
together
4
00:00:06,000 --> 00:00:05,000
backwards`;
  expect(read(text)).toEqual(["30+30 first", "60+90 second together", "180+60 backwards"]);
});

test("a number on its own line is said when it is not the next cue's", () => {
  expect(
    read("1\n00:00:01,000 --> 00:00:02,000\n42\n\n2\n00:00:03,000 --> 00:00:04,000\n7"),
  ).toEqual(["30+30 42", "90+30 7"]);
});

test("empty cues are left out and a file without cues says so", () => {
  expect(read("1\n00:00:01,000 --> 00:00:02,000\n\n2\n00:00:03,000 --> 00:00:04,000\nyes")).toEqual(
    ["90+30 yes"],
  );
  for (const t of ["", "WEBVTT", "Dear diary,\n\n1\n2\n"])
    expect(readSubtitles(t, FPS)).toMatchObject({ ok: false });
});

test("word times in a vtt are kept, and come back from what is written", () => {
  const [l] = lines("00:01.000 --> 00:03.000\nSo <00:01.500>it <00:02.500><c>begins</c>");
  expect(l!.words).toEqual([
    { text: "So", from: 0, to: 15 },
    { text: "it", from: 15, to: 45 },
    { text: "begins", from: 45, to: 60 },
  ]);
  const made: Line[] = [
    { start: 7, dur: 50, words: l!.words.map((w) => ({ ...w, text: `${w.text}<&>` })) },
    { start: 108_000, dur: 31, words: [{ text: "یک", from: 0, to: 31 }] },
  ];
  const vtt = writeSubtitles("vtt", made, FPS);
  expect(vtt).toContain("00:00:00.233 --> 00:00:01.900\nSo&lt;&amp;&gt; <00:00:00.733>it");
  const back = lines(vtt);
  expect(back.map((x) => [x.start, x.dur])).toEqual([
    [7, 50],
    [108_000, 31],
  ]);
  back[0]!.words.forEach((w, i) => {
    expect(w.text).toBe(made[0]!.words[i]!.text);
    expect(w.from).toBeCloseTo(made[0]!.words[i]!.from, 0);
  });
});

test("an srt written here reads back to the frame", () => {
  const made = Array.from({ length: 50 }, (_, i) => ({
    start: i * 37,
    dur: 36,
    words: [{ text: `line ${i}`.replace(" ", ""), from: 0, to: 36 }],
  }));
  const srt = writeSubtitles("srt", made, 29);
  expect(srt.startsWith("1\n00:00:00,000 --> 00:00:01,241\nline0\n\n2\n")).toBe(true);
  const r = readSubtitles(srt, 29);
  expect(r.ok && r.lines.map((l) => [l.start, l.dur])).toEqual(made.map((l) => [l.start, l.dur]));
});
