import { afterEach, expect, it, vi } from "vitest";
import { deckPlan } from "../../../src/editor/ask/deck/plan";

vi.mock("../../../src/editor/ask/ticket", () => ({ agentTicket: async () => ({ ticket: "t" }) }));
afterEach(() => vi.unstubAllGlobals());

const at = Promise.resolve({ host: "localhost:1", docId: "d" });
const slide = (title: string) => ({
  title,
  message: "So it is.",
  kind: "statement",
  layout: "",
  facts: [],
  chart: { form: "none", unit: "", labels: [], series: [] },
  picture: "",
  photo: "",
  sample: false,
  notes: "",
});
const outline = (...titles: string[]) =>
  JSON.stringify({ title: "Bees", audience: "All", slides: titles.map(slide) });

// answers each request in turn; one that hangs ends only when it is called off
type Answer = { body: string; hang?: boolean } | { status: number };
const answers = (list: Record<string, Answer[]>) => {
  const sent: { path: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname.split("/").at(-1)!;
    sent.push({ path, body: JSON.parse(init.body as string) });
    const a = list[path]?.shift() ?? { status: 500 };
    if ("status" in a) return new Response("{}", { status: a.status });
    const body = new ReadableStream({
      start(c) {
        c.enqueue(new TextEncoder().encode(a.body));
        if (!a.hang) c.close();
        init.signal?.addEventListener("abort", () => c.error(init.signal?.reason));
      },
    });
    return new Response(body);
  });
  return sent;
};
const titles = (p: ReturnType<typeof deckPlan>) => p.get().slides.map((s) => s.title);
const written = (p: ReturnType<typeof deckPlan>) =>
  vi.waitFor(() => expect(p.get().writing || p.get().looking).toBe(false));

it("writes an outline that can be changed by hand", async () => {
  answers({ outline: [{ body: outline("One", "Two", "Three") }] });
  const p = deckPlan(at, "Bees");
  await written(p);
  expect(titles(p)).toEqual(["One", "Two", "Three"]);
  // nobody answered for the look, so one of ours stands in
  expect(p.get().look?.name).toBeTruthy();
  p.move(0, 2);
  p.edit(0, { title: "Second" });
  expect(titles(p)).toEqual(["Second", "Three", "One"]);
  p.move(0, -1);
  p.remove(1);
  p.add();
  expect(titles(p)).toEqual(["Second", "", "One"]);
  expect(new Set(p.get().slides.map((s) => s.id)).size).toBe(3);
});

it("a change is written over the outline there is, and one that fails leaves it", async () => {
  const sent = answers({
    outline: [
      { body: outline("One", "Two") },
      { body: outline("Uno", "Dos") },
      { status: 500 },
      { body: outline("A", "B", "C") },
    ],
  });
  const p = deckPlan(at, "Bees");
  await written(p);
  await p.write("in Spanish");
  expect(titles(p)).toEqual(["Uno", "Dos"]);
  const { body } = sent.filter((s) => s.path === "outline")[1]!;
  expect(body).toMatchObject({ change: "in Spanish", now: { slides: [{ title: "One" }, {}] } });
  await p.write("longer");
  expect(titles(p)).toEqual(["Uno", "Dos"]);
  expect(p.get().error).toBeTruthy();
  // trying again asks for the same change of the same outline
  await p.again();
  expect(sent.at(-1)!.body).toMatchObject({
    change: "longer",
    now: { slides: [{ title: "Uno" }, {}] },
  });
  expect(titles(p)).toEqual(["A", "B", "C"]);
});

it("a stop keeps what is written of a new outline", async () => {
  const half = outline("One", "Two", "Three").slice(0, -30);
  answers({ outline: [{ body: half, hang: true }] });
  const p = deckPlan(at, "Bees");
  await vi.waitFor(() => expect(titles(p).length).toBeGreaterThan(1));
  p.halt();
  await written(p);
  expect(titles(p).slice(0, 2)).toEqual(["One", "Two"]);
  expect(p.get().error).toBeUndefined();
});
