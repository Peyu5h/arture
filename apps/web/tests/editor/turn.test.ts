import type { UIMessage } from "ai";
import { expect, it } from "vitest";
import { midTurn } from "../../src/editor/ask/turn";

const tool = (name: string, state: string) => ({
  type: `tool-${name}`,
  toolCallId: name,
  state,
  input: {},
  ...(state === "output-available" && { output: { ok: true } }),
});
const step = { type: "step-start" };
const says = { type: "text", text: "Done.", state: "done" };
const turn = (...parts: object[]) =>
  [
    { id: "u", role: "user", parts: [{ type: "text", text: "a poster" }] },
    { id: "a", role: "assistant", parts },
  ] as UIMessage[];
const asks = (p: UIMessage["parts"][number]) =>
  p.type === "tool-ask_user" && "state" in p && p.state === "input-available";

it("the turn goes on while the browser looks for photos and until the next step starts", () => {
  expect(midTurn(turn(step, tool("find_photos", "input-available")), asks)).toBe(true);
  expect(midTurn(turn(step, tool("find_photos", "output-available")), asks)).toBe(true);
});

it("it is over once the agent has spoken, and paused while it waits for you", () => {
  expect(midTurn(turn(step, tool("look", "output-available"), step, says), asks)).toBe(false);
  expect(midTurn(turn(step, tool("ask_user", "input-available")), asks)).toBe(false);
  expect(midTurn(turn(step, tool("ask_user", "output-available")), asks)).toBe(true);
});
