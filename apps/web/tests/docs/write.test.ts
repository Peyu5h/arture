import type { JSONContent } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { describe, expect, test } from "vitest";
import { fromMarkdown, toMarkdown } from "@/docs/convert/markdown";
import { proposals } from "@/docs/edit/slots";
import { prepare } from "@/docs/write/ask";
import { choices } from "@/docs/write/choices";
import { type Change, changes } from "@/docs/write/diff";
import { blocksOf, fitIn } from "@/docs/write/fit";
import { pack, unpack } from "@/docs/write/pack";
import { accept, drop, proposalOf, propose } from "@/docs/write/proposal";
import { explain } from "@/docs/write/stream";
import { below, chosen, here } from "@/docs/write/target";
import { page, schema } from "./kit";

const md = (blocks: JSONContent[]) => toMarkdown({ type: "doc", content: blocks }).trim();
const read = (text: string) => fromMarkdown(text);
const picture = (alt: string): JSONContent => ({
  type: "picture",
  attrs: { src: `local:${alt}`, url: null, alt, w: 4, h: 3, width: 40 },
});

describe("what is sent and what comes back", () => {
  test.each([
    ["headings and marks", "## A *plan*\n\nSome **bold** and [a link](https://example.com)."],
    ["lists", "- one\n  - deep\n- two\n\n1. first\n2. second"],
    ["tasks", "- [ ] open\n- [x] done"],
    ["a table", "| Day    | What |\n| ------ | ---- |\n| Monday | Clay |"],
    ["a callout and code", "> [!TIP]\n> Mind it\n\n```typescript\nconst a = 1;\n```"],
    ["words that look like signs", "1\\. not a list\n\n\\- nor this\n\n\\# nor that"],
  ])("%s survive the trip", (_, text) => {
    const old = read(text);
    const sent = pack(old);
    expect(sent.kept).toEqual([]);
    const back = unpack(sent.text, sent, old);
    expect(back.ok && md(back.blocks)).toBe(text);
  });

  test("a gap in brackets is read as it is written", () => {
    expect(pack(read("We expect \\[number of visitors\\] on Monday.")).text).toBe(
      "We expect [number of visitors] on Monday.",
    );
  });

  test("a picture is only named, and comes back as it was", () => {
    const old = [...read("Before"), picture("Hills"), ...read("After")];
    const sent = pack(old);
    expect(sent.text).toBe("Before\n\n[[keep 1: Hills]]\n\nAfter");
    const back = unpack("Later\n\n[[keep 1: Hills]]\n\nEarlier", sent, old);
    expect(back.ok && back.blocks[1]).toEqual(old[1]);
  });

  test("a picture that the answer forgot or put in a line has its own place again", () => {
    const old = [...read("Before"), picture("Hills"), ...read("After")];
    const sent = pack(old);
    const types = (answer: string) => {
      const back = unpack(answer, sent, old);
      return back.ok && back.blocks.map((b) => b.type);
    };
    expect(types("One\n\nTwo")).toEqual(["paragraph", "picture", "paragraph"]);
    expect(types("See [[keep 1: Hills]] here")).toEqual(["paragraph", "picture", "paragraph"]);
    expect(types("A\n\n[[keep 1: Hills]]\n\n[[keep 1: Hills]]\n\nB")).toEqual([
      "paragraph",
      "picture",
      "paragraph",
    ]);
  });

  test("a picture that was never there is refused", () => {
    expect(unpack("Look\n\n[[keep 9: Not there]]", pack(read("Words")), [])).toMatchObject({
      ok: false,
    });
  });

  test("words in the page that look like our sign stay words", () => {
    const old = read("Write \\[\\[keep 1: x\\]\\] here");
    const sent = pack(old);
    const back = unpack(sent.text, sent, old);
    expect(back.ok && back.blocks[0]?.content?.[0]?.text).toBe("Write [[keep 1: x]] here");
  });

  test("a table with joined cells is kept whole rather than broken", () => {
    const [table] = read("| a | b |\n| - | - |\n| c | d |");
    const row = table!.content![1]!;
    row.content = [{ ...row.content![0], attrs: { colspan: 2 } }];
    const sent = pack([table!, ...read("Words")]);
    expect(sent.text).toBe("[[keep 1: table that stays as it is]]\n\nWords");
  });

  test("a table keeps the widths of its columns", () => {
    const [table] = read("| a | b |\n| - | - |\n| c | d |");
    for (const row of table!.content!)
      row.content!.forEach((c, i) => {
        c.attrs = { colwidth: [100 + i] };
      });
    const back = unpack("| A | B |\n| - | - |\n| C | D |\n| E | F |", pack([table!]), [table!]);
    const last = back.ok ? back.blocks[0]!.content!.at(-1)!.content! : [];
    expect(last.map((c) => c.attrs?.colwidth)).toEqual([[100], [101]]);
  });

  test("a fence around the whole answer is taken off", () => {
    const back = unpack("```markdown\n# A\n\nB\n```", pack([]), []);
    expect(back.ok && back.blocks.map((b) => b.type)).toEqual(["heading", "paragraph"]);
  });
});

// doing what the marks in the page say has to give what accepting gives
function carryOut(doc: Node, all: Change[]) {
  let state = EditorState.create({ doc });
  const tr = state.tr;
  const cuts = all.filter((c) => c.kind === "cut");
  for (const c of all.filter((c) => c.kind === "add"))
    tr.insert(tr.mapping.map(c.at, 1), c.content);
  for (const c of cuts) tr.delete(tr.mapping.map(c.from, 1), tr.mapping.map(c.to, -1));
  state = state.apply(tr);
  return state.doc;
}
const docOf = (text: string) => Node.fromJSON(schema, { type: "doc", content: read(text) });

describe("the difference", () => {
  const between = (a: string, b: string) => {
    const old = docOf(a);
    return { old, all: changes(old.content, docOf(b).content, 0) };
  };
  const said = (old: Node, all: Change[]) =>
    all.map((c) =>
      c.kind === "cut"
        ? `-${old.textBetween(c.from, c.to, " ")}`
        : `+${c.content.textBetween(0, c.content.size, " ")}`,
    );

  test("one changed word is one changed word", () => {
    const { old, all } = between(
      "The very big hall is open on Monday for everyone.",
      "The large hall is open on Monday for everyone.",
    );
    expect(said(old, all)).toEqual(["-very big", "+large"]);
  });

  test("a sentence written anew is not a jumble of words", () => {
    const { old, all } = between(
      "We make things out of clay every day.",
      "Pottery is our trade, from morning until night.",
    );
    expect(all.map((c) => [c.kind, c.block])).toEqual([
      ["cut", true],
      ["add", true],
    ]);
    expect(said(old, all)[0]).toContain("We make things");
  });

  test("a table with the same grid changes cell by cell", () => {
    const { old, all } = between(
      "| Day | What |\n| - | - |\n| Monday | Clay work |",
      "| Day | What |\n| - | - |\n| Tuesday | Clay work |",
    );
    expect(said(old, all)).toEqual(["-Monday", "+Tuesday"]);
  });

  test("nothing changed gives nothing", () => {
    expect(between("# A\n\n- b\n- c", "# A\n\n- b\n- c").all).toEqual([]);
  });

  test.each([
    ["words", "One two three four.", "One three four five."],
    ["marks only", "One two three four.", "One **two** three four."],
    ["a new block", "A line here.\n\nAnother line.", "A line here.\n\n## New\n\nAnother line."],
    ["a block less", "A line here.\n\nGone now.\n\nAnother line.", "A line here.\n\nAnother line."],
    [
      "items",
      "- one here\n- two here\n- three here",
      "- one here\n- two there\n- four here\n- five",
    ],
    ["another kind of block", "Some words here.", "- Some\n- words\n- here"],
    ["cells", "| a | b |\n| - | - |\n| c | |", "| a | b |\n| - | - |\n| | new words in here |"],
    ["rows", "| a | b |\n| - | - |\n| c | d |", "| a | b |\n| - | - |\n| c | d |\n| e | f |"],
    ["a break", "One  \ntwo three four", "One two  \nthree four"],
    [
      "nested",
      "> [!TIP]\n> Mind the step now.\n>\n> - a b c",
      "> [!TIP]\n> Mind the gap now.\n>\n> - a b d",
    ],
  ])("what is marked is what accepting does: %s", (_, a, b) => {
    const { old, all } = between(a, b);
    expect(all.length).toBeGreaterThan(0);
    expect(md(carryOut(old, all).toJSON().content)).toBe(md(docOf(b).toJSON().content));
  });
});

describe("what a request is about", () => {
  const target = (p: ReturnType<typeof page>) => {
    const t = chosen(p.editor.state)!;
    return [t.kind, md(blocksOf(p.editor.state.doc, t))];
  };

  test("words, a whole line, several blocks, some items", () => {
    const p = page("## Dull\n\nBefore old words after.\n\n- a\n- b\n- c\n\nEnd");
    p.caret("old", "words");
    expect(target(p)).toEqual(["words", "old words"]);
    p.caret("old");
    expect(target(p)).toEqual(["blocks", "Before old words after."]);
    p.caret("ull", "Before");
    expect(target(p)).toEqual(["blocks", "## Dull\n\nBefore old words after."]);
    p.caret("b", "c");
    expect(target(p)).toEqual(["items", "- b\n- c"]);
    p.caret("c", "End");
    expect(target(p)).toEqual(["blocks", "- a\n- b\n- c\n\nEnd"]);
  });

  test("spaces at the ends of a selection are left alone", () => {
    const p = page("Before old after.");
    p.caret(" old", "old ");
    expect(target(p)).toEqual(["words", "old"]);
  });

  test("numbers go on where the list is", () => {
    const p = page("1. a\n2. b\n3. c");
    p.caret("b");
    expect(target(p)).toEqual(["items", "2. b"]);
  });

  test("a summary goes below what it sums up", () => {
    const p = page("One\n\n- a\n- b\n\nTwo");
    p.caret("a");
    const t = below(p.editor.state.doc, chosen(p.editor.state)!);
    expect(p.editor.state.doc.resolve(t.from).nodeAfter?.textContent).toBe("Two");
  });

  test("an empty page is taken whole", () => {
    const p = page("");
    expect(here(p.editor.state)).toMatchObject({ kind: "blocks", from: 0 });
  });
});

describe("an answer in its place", () => {
  const swapped = (text: string, words: [string, string?], answer: string) => {
    const p = page(text);
    p.caret(...words);
    const made = fitIn(p.editor.state.doc, chosen(p.editor.state)!, read(answer));
    if (!made.ok) return made.error;
    const { from, to, next } = made.swap;
    const { tr } = p.editor.state;
    return md(tr.replaceWith(from, to, next).doc.toJSON().content);
  };

  test("words stay in their line, even when they come as two", () => {
    expect(swapped("An old word here", ["old", "word"], "new\n\none")).toBe("An new one here");
    expect(swapped("An old word here", ["old", "word"], "| a |\n| - |\n| b |")).toMatch(/middle/);
  });

  test("items take items, and any kind of list", () => {
    expect(swapped("- a\n- b\n- c", ["b"], "- x\n- y")).toBe("- a\n- x\n- y\n- c");
    expect(swapped("- [x] a\n- [ ] b", ["b"], "- x\n- y")).toBe("- [x] a\n- [ ] x\n- [ ] y");
    expect(swapped("- a\n- b", ["b"], "Just words")).toBe("- a\n- Just words");
  });

  test("something that is no list parts the list", () => {
    expect(swapped("- a\n- b\n- c", ["b"], "## Now")).toBe("- a\n\n## Now\n\n- c");
  });
});

describe("a suggestion", () => {
  const plugins = proposals.extension.config.addProseMirrorPlugins!.call({} as never);
  const suggest = (text: string, words: string, answer: string) => {
    const p = page(text, plugins);
    p.caret(words);
    const target = chosen(p.editor.state)!;
    const made = fitIn(p.editor.state.doc, target, read(answer));
    if (!made.ok) throw new Error(made.error);
    propose(p.editor, { target, swap: made.swap, state: "ready" });
    return p;
  };
  const type = (p: ReturnType<typeof page>, at: number, text: string) =>
    p.editor.view.dispatch(p.editor.state.tr.insertText(text, at));

  test("is never in the document until it is accepted, in one step", () => {
    const p = suggest("One old line.\n\nTwo", "old", "One new line.");
    expect(p.md()).toBe("One old line.\n\nTwo");
    expect(p.steps()).toBe(0);
    expect(accept(p.editor)).toBe(true);
    expect(p.md()).toBe("One new line.\n\nTwo");
    expect(p.steps()).toBe(1);
    expect(proposalOf(p.editor)).toBeNull();
  });

  test("moves along while the person writes elsewhere", () => {
    const p = suggest("Top\n\nOne old line.\n\nTwo", "old", "One new line.");
    type(p, p.at("Top"), "More on ");
    type(p, p.at("Two"), "And ");
    expect(proposalOf(p.editor)?.state).toBe("ready");
    accept(p.editor);
    expect(p.md()).toBe("More on Top\n\nOne new line.\n\nAnd Two");
  });

  test("is out of date once its text changes, and then cannot be accepted", () => {
    const p = suggest("One old line.\n\nTwo", "old", "One new line.");
    type(p, p.at("old"), "very ");
    expect(proposalOf(p.editor)?.state).toBe("stale");
    expect(accept(p.editor)).toBe(false);
    expect(p.md()).toBe("One very old line.\n\nTwo");
    drop(p.editor);
    expect(proposalOf(p.editor)).toBeNull();
  });

  test("a page that ends in a table still has a line to write on", () => {
    const p = suggest("Words", "Words", "| a |\n| - |\n| b |");
    accept(p.editor);
    expect(p.editor.state.doc.lastChild?.type.name).toBe("paragraph");
  });
});

describe("what is asked", () => {
  test("the words around it go along, without the pictures", () => {
    const p = page("# Plan\n\nIt began.\n\n- first\n- next\n\nIt ended.");
    p.caret("first");
    const target = chosen(p.editor.state)!;
    const r = prepare(p.editor.state.doc, "My page", { task: "improve" }, target, target);
    expect(r.ok && r.ask).toMatchObject({
      text: "- first",
      title: "My page",
      headings: ["# Plan"],
      before: "# Plan\n\nIt began.",
      after: "- next\n\nIt ended.",
      inline: false,
    });
  });

  test("words in a line see the rest of the line", () => {
    const p = page("It is a very old hall.");
    p.caret("very", "old");
    const target = chosen(p.editor.state)!;
    const r = prepare(p.editor.state.doc, "", { task: "improve" }, target, target);
    expect(r.ok && r.ask).toMatchObject({ before: "It is a", after: "hall.", inline: true });
  });

  test("too much text is said before it is sent", () => {
    const p = page("word ".repeat(5000));
    p.caret("word");
    const target = chosen(p.editor.state)!;
    const ask = (task: "improve" | "summarise") =>
      prepare(p.editor.state.doc, "", { task }, target, target).ok;
    expect([ask("improve"), ask("summarise")]).toEqual([false, true]);
  });

  test("choices fit what is typed", () => {
    const facts = { mode: "change", title: "", before: true, long: true } as const;
    const ids = (typed: string, list: "tone" | "translate" | null = null) =>
      choices(facts, list, typed).map((c) => c.id);
    expect(ids("")[0]).toBe("improve");
    expect(ids("short")).toEqual(["shorter", "ask"]);
    expect(ids("say it to children")).toEqual(["ask"]);
    expect(ids("Marathi", "translate")).toEqual(["into-Marathi"]);
    const fresh = { mode: "new", title: "", before: false, long: false } as const;
    expect(choices(fresh, null, "")).toEqual([]);
    expect(choices(fresh, null, "a plan").map((c) => c.id)).toEqual(["draft", "outline", "write"]);
  });

  test("a refusal is said in plain words", () => {
    expect(explain(429, "writing limit for this hour")).toMatchObject({ again: false });
    expect(explain(404, "")).toMatchObject({ error: /not set up/ });
    expect(explain(500, "boom")).toMatchObject({ again: true });
  });
});
