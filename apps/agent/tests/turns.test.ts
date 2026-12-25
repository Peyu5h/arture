import type { UIMessage } from "ai";
import { expect, test } from "vitest";
import {
  called,
  freshPictures,
  isBigWork,
  nextTool,
  steps,
  unfinished,
  wantsDrawing,
} from "../src/turns";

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

test("a design asked for without photos is heard", () => {
  const says = (text: string) => [{ id: "u", role: "user", parts: [{ type: "text", text }] }];
  const drawn = (text: string) => wantsDrawing(says(text) as UIMessage[]);
  for (const text of ["A typographic poster", "logo for a cafe", "no photos please", "only type"])
    expect(drawn(text)).toBe(true);
  for (const text of ["Poster for a bike repair class", "A post about our new drawer"])
    expect(drawn(text)).toBe(false);
  expect(called(chat, "look")).toBe(true);
  expect(called(chat, "find_photos")).toBe(false);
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

test("a design cannot end before a clean look at its last change", () => {
  const did = (tool: string, output: object = {}) => ({
    type: `tool-${tool}`,
    toolCallId: tool,
    state: "output-available",
    input: {},
    output,
  });
  const after = (...parts: object[]) =>
    unfinished([chat[0]!, { id: "a", role: "assistant", parts }] as UIMessage[]);
  const broken = did("look", { issues: [{ severity: "error" }] });
  expect(after(did("load_skill"))).toBe(false);
  expect(after(did("apply_ops"))).toBe(true);
  expect(after(did("apply_ops"), broken)).toBe(true);
  expect(after(did("apply_ops"), did("look", { issues: [{ severity: "warn" }] }))).toBe(false);
  expect(after(did("look", { issues: [] }), did("apply_ops"))).toBe(true);
  // a pass that mended nothing is not followed by another; one that failed was not a pass
  const worse = did("look", { issues: [{ severity: "error" }, { severity: "error" }] });
  const pass = did("apply_ops", { ok: true });
  expect(after(did("apply_ops"), worse, pass, broken)).toBe(true);
  expect(after(did("apply_ops"), broken, pass, { ...broken })).toBe(false);
  expect(after(did("apply_ops"), broken, did("apply_ops", { ok: false }), { ...broken })).toBe(
    true,
  );
  // a close look at one layer is not a look at the design, and an edited photo needs one
  const near = did("look", { layer: "a", issues: [] });
  expect(after(did("apply_ops"), near)).toBe(true);
  expect(after(did("edit_photo", { layer: "a" }))).toBe(true);
  expect(after(did("edit_photo", { layer: "a" }), did("look", { issues: [] }))).toBe(false);
  expect(isBigWork([chat[0]!, { id: "a", role: "assistant", parts: [near] }] as UIMessage[])).toBe(
    false,
  );
  // reading the page over and over is no progress
  const next = (...parts: object[]) =>
    nextTool([chat[0]!, { id: "a", role: "assistant", parts }] as UIMessage[]);
  expect(next(did("apply_ops"))).toBe("required");
  expect(next(did("apply_ops"), did("find_photos"))).toBe("required");
  expect(next(did("apply_ops"), did("read_doc"))).toMatchObject({ toolName: "look" });
  expect(next(did("apply_ops"), broken, did("read_doc"))).toMatchObject({ toolName: "apply_ops" });
  // a fix is looked at next, unless part of it failed
  const fixed = did("apply_ops", { ok: true });
  expect(next(did("apply_ops"), broken, fixed)).toMatchObject({ toolName: "look" });
  expect(next(did("apply_ops"), broken, did("apply_ops", { ok: false }))).toBe("required");
  expect(next(fixed, fixed)).toBe("required");
  expect(next(did("apply_ops"), did("look", { issues: [] }))).toBe("auto");
  // nor is looking closer at the same photo
  const closer = did("look", { layer: "mug", issues: [] });
  expect(next(did("edit_photo"), closer)).toBe("required");
  expect(next(did("edit_photo"), closer, closer)).toMatchObject({ toolName: "apply_ops" });
  expect(next(did("edit_photo"), did("show_plan"), closer)).toMatchObject({
    toolName: "apply_ops",
  });
  const boxed = did("look", { issues: [{ severity: "error", fix: "edit_photo" }] });
  expect(next(did("apply_ops"), boxed)).toMatchObject({ toolName: "edit_photo" });
  expect(next(did("apply_ops"), boxed, did("edit_photo"))).toBe("required");
  // a second look at the same page shows the same page
  expect(next(did("apply_ops"), broken, broken)).toMatchObject({ toolName: "apply_ops" });
  // one that would not go on is not asked the same again
  const stuck = [did("apply_ops"), broken];
  expect(
    nextTool([chat[0]!, { id: "a", role: "assistant", parts: stuck }] as UIMessage[], true),
  ).toBe("auto");
  // it tried, and the user is waiting
  expect(after(did("apply_ops"), ...Array(5).fill(broken))).toBe(false);
});
