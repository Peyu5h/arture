import type { Mood } from "@arture/ui/agent";
import { COSTS, HEADLINE, LINES_OVER, SETS, TOTAL } from "./board-art";
import type { Stage } from "./script";

export const PROMPT = "Launch kit for our late-night jazz session, Friday 14 March";
export const PIECES = [
  { id: "poster", name: "Poster", meta: "1080 × 1350" },
  { id: "deck", name: "Slides", meta: "Running order" },
  { id: "note", name: "Press note", meta: "240 words" },
  { id: "sheet", name: "Budget", meta: "$2,650" },
  { id: "reel", name: "Reel", meta: "15 seconds" },
] as const;
type Piece = (typeof PIECES)[number]["id"];

export type View = { mood: Mood; say: string; step: number; live: Piece | "brand" | null };
export const DONE: View = {
  mood: "happy",
  say: "Your launch kit is ready",
  step: PIECES.length,
  live: null,
};
// what the page opens with: the brief is sent and the poster has begun
export const START: View = {
  mood: "working",
  say: "Making the poster",
  step: 0,
  live: "poster",
};
export const COLOURS = ["#ff592e", "#1a9c8c", "#d8467c", "#4778f0"];

const BASSLINE = ["bass", "neck", "hole", "bridge", "tail", "strings"];
const WORDS = ["late", "jazz", "session", "facts"];

// from one sentence to five pieces, then one colour changes all of them
export async function build(s: Stage, show: (v: Partial<View>) => void) {
  const kit = s.el("kit")!;
  const parts: Record<Piece, string[]> = {
    poster: ["ink", ...BASSLINE, ...WORDS],
    deck: ["deck-ground", "deck-bass", "deck-title-0", "deck-title-1"].concat(
      SETS.map((_, i) => `deck-set-${i}`),
    ),
    note: ["note-ground", "note-date", ...HEADLINE.map((_, i) => `note-head-${i}`)],
    sheet: COSTS.flatMap((_, i) => [`sheet-item-${i}`, `sheet-cost-${i}`]).concat("sheet-sum"),
    reel: ["reel-ground", "reel-bass", "reel-word-0", "reel-word-1", "reel-line"].concat(
      LINES_OVER.map((_, i) => `reel-over-${i}`),
    ),
  };
  const together = (ids: string[], y = 10, gap = 0.09) =>
    Promise.all(ids.map((id, i) => s.wait(i * gap + 0.01).then(() => s.come(id, y))));

  // the first time the page itself is the start; later the finished kit gives way to it
  if (!s.root.hasAttribute("data-fresh")) {
    await s.wait(2.6);
    await s.to("canvas", { opacity: 0 }, { duration: 0.3 });
  }
  s.set("you", s.spot("canvas", 0.55, 0.9));
  s.hide("agent", "colours", ...Object.values(parts).flat());
  s.set("ink", { opacity: 1 });
  for (const { id } of PIECES)
    if (id !== "poster") s.el(`frame-${id}`)?.setAttribute("data-empty", "");
  s.set(s.all("note-line-"), { scaleX: 0 });
  s.set("reel-bar", { scaleX: 0 });
  s.el("sheet-total")!.textContent = "";
  s.el("reel-bass")?.removeAttribute("data-on");
  s.set("agent", s.spot("frame-poster", 0.55, 0.3));
  s.root.removeAttribute("data-fresh");
  show(START);
  void s.to("canvas", { opacity: 1 }, { duration: 0.25 }).catch(() => {});
  await s.to("agent", { opacity: 1 }, { duration: 0.2 });

  for (const [i, p] of PIECES.entries()) {
    if (!s.shows(`frame-${p.id}`)) continue;
    show({ mood: "working", say: `Making the ${p.name.toLowerCase()}`, step: i, live: p.id });
    if (i) await s.click("agent", `frame-${p.id}`, 0.12, 0.14);
    s.el(`frame-${p.id}`)?.removeAttribute("data-empty");
    if (p.id === "poster") {
      await s.trace("agent", "bass-line", 1.5);
      await s.to("bass", { opacity: 1 }, { duration: 0.25 });
      s.hide("bass-line");
      await together(BASSLINE.slice(1), 0, 0.07);
      await s.click("agent", "jazz", 0.1, 0.7);
      await together(WORDS, 24);
    }
    if (p.id === "deck") {
      await s.to("deck-ground", { opacity: 1 }, { duration: 0.25 });
      await s.to("deck-bass", { opacity: [0, 1], x: [120, 0] }, { duration: 0.5 });
      await s.click("agent", "deck-title-0", 0.1, 0.8);
      await together(parts.deck.slice(2), 24);
    }
    if (p.id === "note") {
      await together(parts.note, 18);
      await s.go("agent", "note-line-0", 0.05, 0.5);
      await Promise.all([
        s.go("agent", "note-line-8", 0.95, 1, 0.9),
        ...s
          .all("note-line-")
          .map((l, k) => s.wait(k * 0.1).then(() => s.to(l, { scaleX: 1 }, { duration: 0.25 }))),
      ]);
    }
    if (p.id === "sheet") {
      for (const k of COSTS.keys()) {
        void s.go("agent", `sheet-cost-${k}`, 1.1, 1, 0.25).catch(() => {});
        await together([`sheet-item-${k}`, `sheet-cost-${k}`], 0, 0.06);
      }
      await s.click("agent", "sheet-sum", 0.8, 0.5);
      await s.to("sheet-sum", { opacity: 1 }, { duration: 0.2 });
      await s.count(0, TOTAL, 0.6, (v) => {
        s.el("sheet-total")!.textContent = Math.round(v).toLocaleString("en-US");
      });
    }
    if (p.id === "reel") {
      await s.to("reel-ground", { opacity: 1 }, { duration: 0.25 });
      await s.to("reel-bass", { opacity: [0, 1], y: [160, 0] }, { duration: 0.5 });
      await s.click("agent", "reel-word-0", 0.2, 0.6);
      await together(parts.reel.slice(2, 5), 40, 0.12);
      s.el("reel-bass")?.setAttribute("data-on", "");
      // the words come in while it plays, as they do in a reel
      await Promise.all([
        s.to("reel-bar", { scaleX: 1 }, { duration: 1.6, ease: "linear" }),
        ...LINES_OVER.map((_, k) =>
          s
            .wait(0.2 + k * 0.6)
            .then(() =>
              s.to(
                `reel-over-${k}`,
                { opacity: [0, 1], scale: [0.7, 1] },
                { duration: 0.35, ease: "backOut" },
              ),
            ),
        ),
      ]);
    }
  }
  await s.to("agent", { opacity: 0 }, { duration: 0.25 });
  show(DONE);
  await s.wait(1);

  // one colour, five pieces
  await s.to("you", { opacity: 1 }, { duration: 0.2 });
  await s.click("you", "swatch", 0.5, 0.6);
  show({ mood: "idle", live: "brand" });
  await s.come("colours", 6);
  for (const [i, say] of [
    [1, "New colour, all five pieces"],
    [2, "Or this one"],
    [0, "Back to vermilion"],
  ] as const) {
    await s.click("you", `colour-${i}`, 0.5, 0.6);
    kit.style.setProperty("--kit", COLOURS[i]!);
    show({ say, mood: "happy" });
    await s.wait(1.1);
  }
  void s.to("colours", { opacity: 0 }, { duration: 0.25 }).catch(() => {});
  await s.to("you", { opacity: 0 }, { duration: 0.3 });
  show(DONE);
}
