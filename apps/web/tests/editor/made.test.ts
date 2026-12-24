import type { UIMessage } from "ai";
import { expect, it } from "vitest";
import { made } from "../../src/editor/ask/focus";

const drew = (id: string) => ({
  type: "tool-apply_ops",
  toolCallId: id,
  state: "output-available",
  input: {},
  output: { ok: true, ids: { tmp_a: id } },
});
const says = (text: string) => ({ id: text, role: "user", parts: [{ type: "text", text }] });
const chat = [
  says("a poster"),
  { id: "a1", role: "assistant", parts: [drew("one"), drew("two")] },
  says("clear the page"),
  { id: "a2", role: "assistant", parts: [drew("three")] },
] as UIMessage[];

it("a layer is the agent's own draft only until the user answers", () => {
  expect([...made(chat.slice(0, 2))]).toEqual(["one", "two"]);
  expect([...made(chat)]).toEqual(["three"]);
});
