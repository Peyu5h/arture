import type { LanguageModelV4Prompt } from "@ai-sdk/provider";
import { SYSTEM } from "@arture/ai-client/tools";
import { VIDEO_SYSTEM } from "@arture/ai-client/video-tools";
import type { UIMessage } from "ai";
import { expect, it } from "vitest";
import { openWork } from "../src/open-work";
import { nextStep } from "../src/script";

const timeline = '1920x1080, 30 fps, 20 s long\naudio-1 (audio)\n  n2 audio "song.mp3" 0 to 20';

it("gives a video its own prompt and tools, and everything else the design ones", () => {
  const video = openWork({ kind: "video", doc: timeline });
  expect(video.system.startsWith(VIDEO_SYSTEM)).toBe(true);
  expect(video.system.endsWith(timeline)).toBe(true);
  expect(Object.keys(video.with)).toContain("edit_timeline");
  expect(Object.keys(video.with)).not.toContain("apply_ops");

  const page = { pageId: "p", page: { w: 100, h: 100 }, items: [] };
  const design = openWork({ doc: page });
  expect(design.system.startsWith(SYSTEM)).toBe(true);
  expect(design).toMatchObject({ video: false, blank: true });
  expect(Object.keys(design.with)).toContain("apply_ops");
  // an old page, or a request without the design in it
  expect(openWork(undefined)).toMatchObject({ video: false, system: SYSTEM, blank: false });
});

it("cuts a very long timeline short instead of refusing it", () => {
  const { system } = openWork({ kind: "video", doc: "x".repeat(100_000) });
  expect(system.length).toBeLessThan(VIDEO_SYSTEM.length + 61_000);
});

it("forgets the timelines of earlier requests, and keeps those of this one", () => {
  const said = (id: string, text: string): UIMessage => ({
    id,
    role: "user",
    parts: [{ type: "text", text }],
  });
  const edited = (id: string): UIMessage => ({
    id,
    role: "assistant",
    parts: [
      {
        type: "tool-edit_timeline",
        toolCallId: id,
        state: "output-available",
        input: {},
        output: { ok: true, long: 20, timeline },
      },
    ],
  });
  const all = [said("1", "Faster"), edited("2"), said("3", "Slower"), edited("4")];
  const { messages } = openWork({ kind: "video", doc: timeline }, all);
  expect(messages[1]?.parts[0]).toMatchObject({ output: { ok: true, long: 20 } });
  expect(JSON.stringify(messages[1])).not.toContain("song.mp3");
  expect(messages[3]).toEqual(all[3]);
});

const { system } = openWork({ kind: "video", doc: timeline });
const step = (ask: string, ...done: [string, unknown][]) =>
  nextStep([
    { role: "system", content: system },
    { role: "user", content: [{ type: "text", text: ask }] },
    ...done.map(([toolName, value]): LanguageModelV4Prompt[number] => ({
      role: "tool",
      content: [
        {
          type: "tool-result",
          toolCallId: "c",
          toolName,
          output: { type: "json", value: value as never },
        },
      ],
    })),
  ]).find((p) => p.type === "tool-call" || p.type === "text-start");

it("the scripted editor fades, cuts, asks and looks", () => {
  expect(step("Fade the music out")).toMatchObject({
    toolName: "edit_timeline",
    input: expect.stringContaining('"id":"n2"'),
  });
  expect(step("Cut the pauses")).toMatchObject({ toolName: "find_silences" });
  const found = {
    ok: true,
    clips: [
      { id: "n1", pauses: [[1, 2]] },
      { id: "n2", error: "no" },
    ],
  };
  expect(step("Cut the pauses", ["find_silences", found])).toMatchObject({
    input: expect.stringContaining("[[1,2]]"),
  });
  expect(step("A title?")).toMatchObject({ toolName: "ask_user" });
  const answers = { ok: true, answers: [{ q: "What should it say?", a: "Day one" }] };
  expect(step("A title?", ["ask_user", answers])).toMatchObject({
    input: expect.stringContaining("Day one"),
  });
  expect(step("A promo")).toMatchObject({ toolName: "find_stock" });
  const photos = ["a", "b", "c"].map((id) => ({ id: `photo:${id}`, shot: id === "c" ? "2" : "1" }));
  expect(step("A promo", ["find_stock", { ok: true, photos }])).toMatchObject({
    input: expect.stringContaining('["photo:a","photo:c"]'),
  });
  const dough = [{ id: "clip:pexels-7", shot: "dough" }];
  expect(step("Some footage", ["find_stock", { ok: true, photos: dough }])).toMatchObject({
    input: expect.stringContaining('"asset":"clip:pexels-7"'),
  });
  expect(step("Harbour", ["edit_timeline", { ok: true }])).toMatchObject({ toolName: "look" });
  expect(step("Harbour", ["look", { ok: true }])).toMatchObject({ type: "text-start" });
});
