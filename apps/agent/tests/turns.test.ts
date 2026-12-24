import type { UIMessage } from "ai";
import { expect, test } from "vitest";
import { freshPictures, isBigWork, steps } from "../src/turns";

const look = (n: number) => ({
  type: "tool-look" as const,
  toolCallId: `c${n}`,
  state: "output-available" as const,
  input: {},
  output: { ok: true, image: `pic${n}` },
});
const chat = [
  { id: "u1", role: "user", parts: [{ type: "text", text: "make a poster" }] },
  { id: "a1", role: "assistant", parts: [look(1), look(2)] },
  { id: "u2", role: "user", parts: [{ type: "text", text: "bolder" }] },
  { id: "a2", role: "assistant", parts: [look(3)] },
] as UIMessage[];

test("only the newest pictures are sent again, in their places", () => {
  const out = freshPictures(chat).flatMap((m) => m.parts.map((p) => "output" in p && p.output));
  expect(out).toEqual([
    false,
    { ok: true },
    { ok: true, image: "pic2" },
    false,
    { ok: true, image: "pic3" },
  ]);
  expect(chat[1]!.parts[0]).toMatchObject({ output: { image: "pic1" } });
});

test("steps count from the last thing the user said", () => {
  expect(steps(chat)).toBe(1);
  expect(steps(chat.slice(0, 2))).toBe(2);
});

test("a request becomes design work when the agent plans, searches or looks", () => {
  expect(isBigWork(chat)).toBe(true);
  // what an earlier request needed says nothing about this one
  expect(isBigWork(chat.slice(0, 3))).toBe(false);
  const edit = { type: "tool-apply_ops", toolCallId: "e", state: "input-available", input: {} };
  expect(isBigWork([...chat.slice(0, 3), { ...chat[3]!, parts: [edit] }] as UIMessage[])).toBe(
    false,
  );
});
