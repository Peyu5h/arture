import { Packer } from "docx";
import { strFromU8, unzipSync } from "fflate";
import { afterEach, expect, test, vi } from "vitest";
import { toDocx } from "@/docs/convert/docx-out";
import { fromMarkdown, toMarkdown } from "@/docs/convert/markdown";
import { pageRows } from "@/docs/ui/page-rows";
import { pack, unpack } from "@/docs/write/pack";
import { type LocalDoc, localDocs } from "@/lib/local-docs";

const page = { id: "p1", title: "Trip [2027]", kind: "doc" } as LocalDoc;
const here = () =>
  vi.spyOn(localDocs, "get").mockImplementation((id) => (id === "p1" ? page : undefined));
afterEach(() => vi.restoreAllMocks());

const LINE = "See [Trip \\[2027\\]](/app/w/p1) first.";

test("the address of a page on this device is that page, and goes out as its address", () => {
  here();
  const [line] = fromMarkdown(LINE);
  expect(line?.content?.[1]).toEqual({ type: "pageLink", attrs: { id: "p1", title: page.title } });
  expect(toMarkdown({ type: "doc", content: [line!] }).trim()).toBe(LINE);
  const other = fromMarkdown("[a](/app/w/p2) [b](https://example.com/app/w/p1)")[0]!.content!;
  expect(other.map((n) => n.type)).toEqual(["text", "text", "text"]);
});

test("a link with words of its own keeps them", () => {
  here();
  const [line] = fromMarkdown("See [the budget](/app/w/p1), or /app/w/p1.");
  expect(line!.content!.map((n) => n.type)).not.toContain("pageLink");
  expect(line!.content![1]).toMatchObject({ text: "the budget", marks: [{ type: "link" }] });
});

test("a rewrite keeps the page it names", () => {
  here();
  const old = fromMarkdown(LINE);
  const sent = pack(old);
  expect(sent.kept).toEqual([]);
  const r = unpack(sent.text.replace("first", "before you pack"), sent, old);
  expect(r.ok && r.blocks[0]!.content!.map((n) => n.type)).toEqual(["text", "pageLink", "text"]);
});

test("word gets the name, since the address leads nowhere for a reader", async () => {
  here();
  const zip = unzipSync(await Packer.toBuffer(toDocx("t", { content: fromMarkdown(LINE) })));
  const xml = strFromU8(zip["word/document.xml"]!);
  expect(xml).toContain("Trip [2027]");
  expect(xml).not.toContain("w:hyperlink");
});

test("the list has the pages that match, days, and a page still to be made", () => {
  const act = { link: vi.fn(), say: vi.fn(), make: vi.fn() };
  const docs = ["Budget", "Tour dates", "Today's list"].map((title) => ({
    ...page,
    id: title,
    title,
  }));
  const rows = (q: string) => pageRows(docs, q, act, new Date(2026, 11, 31));
  expect(rows("").map((r) => r.label)).toEqual([
    ...["Budget", "Tour dates", "Today's list"],
    ...["Today", "Tomorrow", "Yesterday"],
  ]);
  const to = rows("to");
  expect(to.map((r) => r.label)).toEqual([
    ...["Tour dates", "Today's list", "Today", "Tomorrow"],
    'New page "to"',
  ]);
  to[3]!.run();
  expect(act.say.mock.calls[0]![0]).toMatch(/January.*2027|2027.*January/);
  rows("Bali ").at(-1)!.run();
  expect(act.make).toHaveBeenCalledWith("Bali");
});
