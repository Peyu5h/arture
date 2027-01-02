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

it("brings a family's rarer letters only for a text that holds them", async () => {
  const { ensureFont, ensureScripts } = await open();
  await Promise.all([ensureFont("Lora"), ensureScripts(["Café"])]);
  expect(fetched.sort()).toEqual(["Geist-Variable", "cat-lora"]);
  await ensureScripts(["Chúc mừng năm mới"]);
  expect(fetched.slice(2).sort()).toEqual(["cat-lora-ext", "cat-lora-vi"]);
  await ensureScripts(["Привет"]);
  expect(fetched.slice(4)).toEqual(["cat-lora-cy"]);
});

it("fetches only the cuts of chinese a text touches, and lists them again after a failure", async () => {
  const lists: string[] = [];
  let online = false;
  vi.stubGlobal("fetch", async (url: string) => {
    lists.push(url);
    if (!online) throw new Error("offline");
    return { ok: true, json: async () => ["U+4E00-4EFF", "U+5B89", "U+65B0"] };
  });
  const { ensureFont, ensureScripts } = await open();
  expect(await ensureFont("Ma Shan Zheng")).toBe(false);
  online = true;
  const ok = await Promise.all([ensureFont("Ma Shan Zheng"), ensureScripts(["新年"])]);
  expect(ok).toEqual([true, true]);
  // the brush alone; the plain face that could stand in for it is only listed
  expect(fetched.sort()).toEqual(["2", "Geist-Variable"]);
  expect(lists.at(-1)).toBe("/fonts/world/noto-sans-sc/ranges.json");
  const { fontFiles } = await import("../../src/lib/font-files");
  expect(fontFiles("Ma Shan Zheng", 400, false, "平安").map((f) => f.url)).toEqual([
    "/fonts/world/ma-shan-zheng/1.woff2",
  ]);
});

it("a font that failed can be asked for again", async () => {
  const { ensureFont } = await open();
  down.add("Anton-Regular");
  const before = families();
  expect(await ensureFont("Anton")).toBe(false);
  down.clear();
  expect(await ensureFont("Anton")).toBe(true);
  expect(families()).toHaveLength(before.length);
});

it("tells the canvas when the browser has fetched a face by itself", async () => {
  const { onFontLoad } = await open();
  const redraw = vi.fn();
  onFontLoad(redraw);
  events.dispatchEvent(new Event("loadingdone"));
  expect(redraw).toHaveBeenCalledOnce();
});
