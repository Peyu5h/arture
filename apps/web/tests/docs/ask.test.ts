import type { DocEdit } from "@arture/ai-client/doc";
import { expect, test, vi } from "vitest";
import { applyEdits } from "@/docs/ask/edit";
import { Places } from "@/docs/ask/places";
import { told } from "@/docs/ask/told";
import { page, schema } from "./kit";

vi.mock("@/docs/ask/photo", () => ({ photoOf: async (search: string) => `no photo of ${search}` }));

function open(markdown: string) {
  const p = page(markdown);
  const places = new Places(p.editor);
  return {
    ...p,
    places,
    run: (...edits: DocEdit[]) => applyEdits(p.editor, places, edits),
  };
}
const START = "## Plan\n\nWe open the **big** hall.\n\n- one\n- two\n\nThe end.";

test("a batch names blocks as they were before it", async () => {
  const p = open(START);
  const done = await p.run(
    { do: "insert", after: 1, text: "First." },
    { do: "insert", after: 1, text: "Second." },
    { do: "replace", from: 3, text: "1. alone" },
    { do: "move", from: 4, after: 0 },
  );
  expect(done).toMatchObject({ ok: true });
  expect(p.md()).toBe(
    "The end.\n\n## Plan\n\nFirst.\n\nSecond.\n\nWe open the **big** hall.\n\n1. alone",
  );
});

test("a few words change and the bold beside them stays", async () => {
  const p = open(START);
  await p.run({ do: "words", from: 2, find: "hall", with: "door" }, { do: "remove", from: 3 });
  expect(p.md()).toContain("We open the **big** door.");
  expect(p.md()).not.toContain("one");
});

test("a mistake in a batch changes nothing and says what is wrong", async () => {
  const p = open(START);
  const first: DocEdit = { do: "remove", from: 1 };
  expect(await p.run(first, { do: "remove", from: 9 })).toEqual({
    ok: false,
    error: "there is no block 9; the page has 4",
  });
  expect(await p.run(first, { do: "words", from: 2, find: "tree", with: "" })).toEqual({
    ok: false,
    error: 'block 2 does not say "tree"',
  });
  expect(await p.run(first, { do: "photo", after: 1, search: "hall" })).toMatchObject({
    ok: false,
  });
  expect(p.md()).toBe(START);
});

test("numbers hold while somebody goes on writing, and are given up once a block is gone", async () => {
  const p = open(START);
  const { editor } = p;
  editor.view.dispatch(editor.state.tr.insert(0, schema.nodes.paragraph!.create()));
  await p.run({ do: "words", from: 2, find: "open", with: "shut" });
  expect(p.md()).toContain("We shut the");
  const { doc, tr } = editor.state;
  p.places.take();
  editor.view.dispatch(tr.delete(0, doc.child(0).nodeSize));
  expect(await p.run({ do: "remove", from: 1 })).toMatchObject({ ok: false });
});

test("the page is told in numbered lines, and a long one is cut with its headings named", () => {
  const { editor } = open(START);
  expect(told(editor, "Opening")).toBe(
    'title: "Opening"\n4 blocks, caret in block 1\n1| ## Plan\n2| We open the **big** hall.\n3| - one\n | - two\n4| The end.',
  );
  expect(told(open("").editor, "")).toContain("the page is empty");
  const long = open(`${`${"word ".repeat(400)}\n\n`.repeat(30)}## Late`).editor;
  const said = told(long, "");
  expect(said.length).toBeLessThan(30_000);
  expect(said).toContain("31| ## Late");
});
