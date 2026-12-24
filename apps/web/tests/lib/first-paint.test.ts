import { getTemplate, TEMPLATES } from "@arture/templates";
import { beforeEach, expect, it, vi } from "vitest";
import { cardOf } from "@/components/cards";
import { openTemplate } from "@/dashboard/open-template";
import { startScript, titleScript } from "@/editor/start";

// the scripts that run before first paint, against the code that takes over from them
let went: string[];
let root: { dataset: Record<string, string>; style: Record<string, string> };

const title = { value: "" };

function visit(url: string) {
  const { pathname, search } = new URL(url, "http://local");
  went = [];
  root = { dataset: {}, style: {} };
  vi.stubGlobal("location", { pathname, search, replace: (to: string) => went.push(to) });
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("history", { replaceState: () => {} });
  title.value = "Untitled design";
  vi.stubGlobal("document", { documentElement: root, getElementById: () => title });
}
const run = (script: string) => new Function(script)();

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.resetModules();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => kept.set(k, v),
  });
});

it("a link to a template makes the design the editor then opens", async () => {
  const { localDocs } = await import("@/lib/local-docs");
  visit("/app?template=night-shift");
  run(openTemplate(TEMPLATES.map(cardOf)));
  const [doc, ...rest] = localDocs.list();
  const t = getTemplate("night-shift")!;
  expect(rest).toEqual([]);
  expect(doc).toMatchObject({ title: t.title, w: t.w, h: t.h, template: "night-shift" });
  expect(went).toEqual([`/app/d/${doc!.id}`]);
});

it("the dashboard opens as usual without a template it knows", () => {
  for (const url of ["/app", "/app?template=nothing-like-it"]) {
    visit(url);
    run(openTemplate(TEMPLATES.map(cardOf)));
    expect(went).toEqual([]);
  }
});

it("only a design with something on it hides the greeting for a new one", async () => {
  const { localDocs } = await import("@/lib/local-docs");
  const { startOf } = await import("@/editor/start");
  const blank = localDocs.create(100, 100);
  const made = localDocs.create(100, 100, "Poster", "night-shift");
  for (const [id, design] of [
    ["unknown", undefined],
    [blank.id, undefined],
    [made.id, "made"],
  ] as const) {
    visit(`/app/d/${id}`);
    run(startScript);
    run(titleScript("title"));
    expect(root.dataset.design).toBe(design);
    expect(title.value).toBe(id === made.id ? "Poster" : "Untitled design");
    expect(startOf(id)).toBe(design ?? "new");
  }
  localDocs.update(blank.id, { blank: undefined });
  expect(startOf(blank.id)).toBe("made");
});
