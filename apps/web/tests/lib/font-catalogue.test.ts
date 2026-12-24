import { beforeEach, expect, it, vi } from "vitest";

// a browser with no fonts but the ones it is asked for; `down` files fail to download
let fetched: string[];
let down: Set<string>;
let events: EventTarget;

class Face {
  status = "unloaded";
  style: string;
  weight: string;
  constructor(
    readonly family: string,
    readonly src: string,
    d: { weight: string; style?: string },
  ) {
    this.weight = d.weight;
    this.style = d.style ?? "normal";
  }
  async load() {
    if (this.status === "loaded") return this;
    if (this.status === "error") throw new Error("failed before");
    fetched.push(this.src.match(/([^/]+)\.woff2/)![1]!);
    this.status = down.has(fetched.at(-1)!) ? "error" : "loaded";
    if (this.status === "error") throw new Error("offline");
    return this;
  }
}

beforeEach(() => {
  vi.resetModules();
  fetched = [];
  down = new Set();
  events = new EventTarget();
  const set = new Set<Face>();
  const fonts = Object.assign(events, {
    add: (f: Face) => set.add(f),
    delete: (f: Face) => set.delete(f),
    [Symbol.iterator]: () => set[Symbol.iterator](),
  });
  vi.stubGlobal("FontFace", Face);
  vi.stubGlobal("document", { fonts });
  return () => vi.unstubAllGlobals();
});
const open = () => import("../../src/lib/font-catalogue");
const families = () => [...(document.fonts as unknown as Iterable<Face>)].map((f) => f.family);

it("fetches only the families asked for, built in or not", async () => {
  const { ensureFont } = await open();
  expect(families()).toContain("Anton");
  expect(fetched).toEqual([]);
  expect(await ensureFont("Fraunces")).toBe(true);
  expect(fetched).toEqual(["Fraunces-Variable", "Fraunces-Italic-Variable"]);
  await Promise.all([ensureFont("Fraunces"), ensureFont("Inter")]);
  expect(fetched.slice(2)).toEqual(["cat-inter"]);
  expect(await ensureFont("Somebody Else's")).toBe(true);
});

it("draws with the interface's Geist instead of fetching a second one", async () => {
  const css = new Face('"Geist"', "url(/_next/Geist.woff2)", { weight: "100 900" });
  document.fonts.add(css as unknown as FontFace);
  const { ensureFont } = await open();
  expect(await ensureFont("Geist")).toBe(true);
  expect(css.status).toBe("loaded");
  expect(fetched).toEqual(["Geist"]);
});

it("text brings Geist, which has the rupee sign, and the script it is written in", async () => {
  const { ensureScripts } = await open();
  await ensureScripts([]);
  expect(fetched).toEqual([]);
  await ensureScripts(["₹99", "வணக்கம்"]);
  expect(fetched.sort()).toEqual(["Geist-Variable", "ind-anek-tamil-tamil"]);
});

it("a font that failed can be asked for again", async () => {
  const { ensureFont } = await open();
  down.add("Anton-Regular");
  expect(await ensureFont("Anton")).toBe(false);
  down.clear();
  expect(await ensureFont("Anton")).toBe(true);
  expect(families().filter((f) => f === "Anton")).toHaveLength(1);
});

it("tells the canvas when the browser has fetched a face by itself", async () => {
  const { onFontLoad } = await open();
  const redraw = vi.fn();
  onFontLoad(redraw);
  events.dispatchEvent(new Event("loadingdone"));
  expect(redraw).toHaveBeenCalledOnce();
});
