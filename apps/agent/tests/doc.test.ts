import { Comment, EditDoc } from "@arture/ai-client/doc";
import { expect, it } from "vitest";
import { asked, step } from "./file-kit";

it("the scripted one writes, shortens and reviews a page", () => {
  expect(EditDoc.safeParse(asked("doc", "A plan").input).success).toBe(true);
  expect(EditDoc.safeParse(asked("doc", "Make it shorter").input).success).toBe(true);
  expect(Comment.safeParse(asked("doc", "Review it").input).success).toBe(true);
  expect(asked("doc", "What can you do?").name).toBe("ask_user");
  expect(JSON.stringify(step("doc", "A plan", "edit_doc"))).toContain("Done.");
});
