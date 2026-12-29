import { Node } from "@tiptap/pm/model";
import { initProseMirrorDoc, updateYFragment } from "@tiptap/y-tiptap";
import { describe, expect, test } from "vitest";
import * as Y from "yjs";
import { ago } from "@/docs/comments/ago";
import { locate, pin, seek, snug } from "@/docs/comments/anchor";
import { stack } from "@/docs/comments/stack";
import { put, reply, setDone, type Thread, threadsIn } from "@/docs/comments/store";
import { fromMarkdown } from "@/docs/convert/markdown";
import { schema } from "./kit";

const read = (md: string) => Node.fromJSON(schema, { type: "doc", content: fromMarkdown(md) });

// a shared text as the editor keeps it, without a screen
function shared(md: string, ydoc = new Y.Doc()) {
  const type = ydoc.getXmlFragment("content");
  let { mapping } = initProseMirrorDoc(type, schema);
  const write = (text: string) => {
    updateYFragment(ydoc, type, read(text), { mapping, isOMark: new Map() } as never);
    ({ mapping } = initProseMirrorDoc(type, schema));
  };
  if (md) write(md);
  const tie = () => ({ doc: ydoc, type, mapping: initProseMirrorDoc(type, schema).mapping });
  const doc = () => initProseMirrorDoc(type, schema).doc;
  const range = (words: string) => {
    let from = -1;
    doc().descendants((n, pos) => {
      if (from < 0 && n.isText && n.text!.includes(words)) from = pos + n.text!.indexOf(words);
    });
    return { from, to: from + words.length };
  };
  const at = (pinned: ReturnType<typeof pin>) => {
    const r = locate(tie(), pinned);
    return r && doc().textBetween(r.from, r.to, "|");
  };
  return { ydoc, write, tie, doc, range, at };
}

describe("where a comment belongs", () => {
  test("it stays with its words while the text around them changes", () => {
    const s = shared("# Top\n\nThe big hall is open.\n\nEnd");
    const mine = pin(s.tie(), s.range("big hall"));
    expect(s.at(mine)).toBe("big hall");
    s.write("# Top\n\nA new line.\n\nThe big hall is open.\n\nEnd");
    s.write("# Top\n\nA new line.\n\nToday the big hall is open.\n\nEnd");
    expect(s.at(mine)).toBe("big hall");
    s.write("# Top\n\nA new line.\n\nToday the big old hall is open.\n\nEnd");
    expect(s.at(mine)).toBe("big old hall");
  });

  test("letters typed right beside the words are not taken in", () => {
    const s = shared("A hall here");
    const mine = pin(s.tie(), s.range("hall"));
    s.write("A small hall here");
    expect(s.at(mine)).toBe("hall");
    s.write("A small halls here");
    expect(s.at(mine)).toBe("hall");
  });

  test("the very first and last words work too", () => {
    const s = shared("One two");
    const first = pin(s.tie(), s.range("One"));
    const last = pin(s.tie(), s.range("two"));
    expect([s.at(first), s.at(last)]).toEqual(["One", "two"]);
  });

  test("over several blocks, and inside a list and a table", () => {
    const s = shared("One line\n\n- item here\n\n| a | b |\n| - | - |\n| cell | d |");
    const from = s.range("line").from;
    const long = pin(s.tie(), { from, to: s.range("item").to });
    expect(s.at(long)).toBe("line|item");
    expect(s.at(pin(s.tie(), s.range("cell")))).toBe("cell");
  });

  test("words that are gone are nowhere", () => {
    const s = shared("Keep this. Drop that. Fin.");
    const mine = pin(s.tie(), s.range("Drop that. "));
    s.write("Keep this. Fin.");
    expect(s.at(mine)).toBeNull();
  });

  test("words in a block that was moved are found by what they say", () => {
    const doc = read("The big hall is open.\n\nThe shop is open.\n\nThe shop is new.");
    const at = seek(doc, "big hall")!;
    expect(doc.textBetween(at.from, at.to)).toBe("big hall");
    expect(seek(doc, "The shop")).toBeNull();
    expect(seek(doc, "new")).toBeNull();
  });

  test("another device finds the same words", () => {
    const s = shared("The big hall");
    const mine = pin(s.tie(), s.range("big"));
    const far = new Y.Doc();
    Y.applyUpdate(far, Y.encodeStateAsUpdate(s.ydoc));
    expect(shared("", far).at(mine)).toBe("big");
  });

  test("a selection shrinks to the letters in it", () => {
    const doc = read("One\n\nTwo\n\n---\n\nThree");
    const end = doc.content.size;
    expect(snug(doc, { from: 4, to: 7 })).toEqual({ from: 6, to: 7 });
    expect(snug(doc, { from: 0, to: end })).toEqual({ from: 1, to: end - 1 });
    expect(snug(doc, { from: 9, to: 11 })).toBeNull();
  });
});

describe("what is kept", () => {
  const by = { device: "d", name: "" };
  const thread: Thread = {
    id: "t",
    quote: "big",
    from: new Uint8Array([1]),
    to: new Uint8Array([2]),
    done: null,
    notes: [{ id: "n", by, at: 1, text: "Hm" }],
  };

  test("answers from two devices both stay", () => {
    const a = new Y.Doc();
    put(a, thread);
    const b = new Y.Doc();
    Y.applyUpdate(b, Y.encodeStateAsUpdate(a));
    reply(a, "t", { id: "a", by, at: 2, text: "From a" });
    reply(b, "t", { id: "b", by, at: 3, text: "From b" });
    setDone(b, "t", 4);
    Y.applyUpdate(a, Y.encodeStateAsUpdate(b));
    const [t] = threadsIn(a);
    expect(t!.notes.map((n) => n.text).sort()).toEqual(["From a", "From b", "Hm"]);
    expect(t!.done).toBe(4);
  });

  test("something that is no comment is passed over", () => {
    const doc = new Y.Doc();
    put(doc, thread);
    doc.getMap("comments").set("odd", new Y.Map([["quote", 1]]));
    expect(threadsIn(doc).map((t) => t.id)).toEqual(["t"]);
  });
});

test("cards stand beside their words, and make way for the chosen one", () => {
  const cards = [
    { id: "a", want: 0, height: 100 },
    { id: "b", want: 20, height: 50 },
    { id: "c", want: 400, height: 50 },
  ];
  expect([...stack(cards, null).values()]).toEqual([0, 108, 400]);
  const low = cards.map((c) => ({ ...c, want: c.want + 300 }));
  expect(Object.fromEntries(stack(low, "b"))).toEqual({ a: 212, b: 320, c: 700 });
  // no room above: they go down as before
  expect(Object.fromEntries(stack(cards, "b"))).toEqual({ a: 0, b: 108, c: 400 });
});

test("time is told as people say it", () => {
  const now = Date.UTC(2026, 11, 29, 12);
  const say = (ms: number) => ago(now - ms, now, "en-GB");
  expect(say(5_000)).toBe("now");
  expect(say(5 * 60_000)).toMatch(/^5 min/);
  expect(say(86_400_000)).toBe("yesterday");
  expect(say(20 * 86_400_000)).toBe("9 Dec");
});
