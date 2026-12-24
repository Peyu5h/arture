import type { UIMessage } from "ai";
import { expect, it } from "vitest";
import { made, touched } from "../../src/editor/ask/focus";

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

it("lined up layers and edited photos are the ones being worked on", () => {
  const did = (name: string, input: object, ids = {}) =>
    touched({ ...drew("x"), type: `tool-${name}`, input, output: { ok: true, ids } } as never);
  const ops = [{ op: "align", ids: ["tmp_a", "old"], x: "left" }];
  expect(did("apply_ops", { ops }, { tmp_a: "new" })).toEqual(["new", "old"]);
  expect(did("edit_photo", { id: "photo", edit: "cutout" })).toEqual(["photo"]);
});
