import { expect, it } from "vitest";
import { runVideoTool } from "../../src/video";
import { videoTools } from "../../src/video/tools";
import { edit } from "./fixture";

// what the model is given for a result, which the worker builds before each step
function told(name: "edit_timeline" | "read_timeline", input: object) {
  const e = edit();
  const output = runVideoTool(e.tl, name, input, e.host, new Set());
  return JSON.stringify(
    videoTools[name].toModelOutput!({ toolCallId: "1", input, output } as never),
  );
}

it("tells the model of an edit that was refused, not only of one that worked", () => {
  const no = told("edit_timeline", { label: "x", ops: [{ op: "delete", id: "nope" }] });
  expect(no).toContain("errors");
  expect(no).toContain("nope");
  const yes = told("edit_timeline", { label: "x", ops: [{ op: "resize", w: 1080, h: 1080 }] });
  expect(yes).toContain("1080x1080");
  expect(yes).not.toContain("changed");
});

it("tells the model what it read", () => {
  expect(told("read_timeline", {})).toContain("1920x1080");
});
