import { clover, egg, heart, leaf, rabbit, ribbonBow, tulips } from "@arture/assets/festive";
import { oval, put, stroke, times } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";

// a rabbit behind a row of eggs
export function easter() {
  const c = card(1080, 1350, "#bfe6d8");
  c.draw("Round", oval(540, 520, 400), "#ffe9a8");
  c.art("Rabbit", rabbit(), { x: 220, y: 120, size: 0.8 });
  c.draw("Grass", "M0 900C280 850 800 850 1080 900V1350H0Z", "#35894a");
  for (const [i, tone] of [
    ["#f2719a", "#ffffff", "#ffc93c", "#7b4fc4"],
    ["#8fd0e8", "#ffffff", "#ffc93c", "#f2719a"],
    ["#ffc93c", "#ffffff", "#f0641e", "#1f8a8a"],
    ["#b79be8", "#ffffff", "#ffc93c", "#f2719a"],
  ].entries())
    c.art("Egg", egg(tone), {
      x: 90 + i * 232,
      y: 800 + (i % 2) * 24,
      size: 0.29,
      turn: i % 2 ? 7 : -7,
    });
  c.write("Title", "Happy Easter", "Pacifico", 148, [540, 1240, 1020], "#ffffff", {
    shadow: { x: 0, y: 6, blur: 0, color: "#2f7a3a" },
  });
  return c.ops;
}

// four leaves, one word
export function patrick() {
  const c = card(1080, 1080, "#0f6b35");
  c.draw(
    "Small clovers",
    times(5, (i) =>
      times(5, (j) =>
        [0, 1, 2].flatMap((k) =>
          put(heart(0, -14, 15), { x: 108 + i * 216, y: 108 + j * 216, turn: k * 120 }),
        ),
      ).flat(),
    ).flat(),
    "#147a3f",
  );
  c.art("Clover", clover(["#57c46b", "#a8e6a8"]), { x: 250, y: 70, size: 0.65 });
  c.write("Title", "LUCKY", "Anton", 270, [540, 962, 900], "#ffd76a", { spacing: 10 });
  c.write(
    "Small line",
    "SAINT PATRICK’S DAY  17 MARCH",
    "Archivo Black",
    36,
    [540, 1026, 1000],
    "#ffffff",
    { spacing: 3 },
  );
  return c.ops;
}

// one large heart
export function valentine() {
  const c = card(1080, 1350, "#ffd9df");
  c.draw("Large heart", heart(540, 560, 430), "#d7263d");
  c.draw(
    "Small hearts",
    [
      [150, 180, 44, -14],
      [930, 220, 56, 14],
      [120, 980, 50, 10],
      [960, 960, 38, -12],
    ].flatMap(([x, y, r, t]) => heart(x!, y!, r!, t!)),
    "#f27a8e",
  );
  c.write("Title", "You,\nalways", "Instrument Serif", 220, [530, 520, 700], "#fff3f0", {
    italic: true,
    lineHeight: 0.9,
  });
  c.write("Wish", "HAPPY VALENTINE’S DAY", "Archivo Black", 54, [540, 1220, 960], "#a5142b", {
    spacing: 4,
  });
  return c.ops;
}

// a photo in a heart for two
export function valentinePhoto() {
  const c = card(1080, 1920, "#a5142b");
  c.draw(
    "Pattern",
    times(6, (i) =>
      times(10, (j) => heart(90 + i * 180 + (j % 2) * 90, 100 + j * 190, 22, 0)).flat(),
    ).flat(),
    "#b3203a",
  );
  c.draw("Heart edge", heart(540, 720, 470), "#ffd9df");
  const mask =
    "M50 91C22 72 4 53 4 32C4 17 15 7 28 7C37 7 46 12 50 21C54 12 63 7 72 7C85 7 96 17 96 32C96 53 78 72 50 91Z";
  c.photo("friend", [110, 250, 860, 860], mask, "#ffb3c0");
  c.write("Title", "My favourite\nperson", "Pacifico", 150, [540, 1410, 1000], "#ffffff", {
    lineHeight: 1.15,
  });
  c.write("Names", "Aarav and Meera", "Instrument Serif", 84, [540, 1740, 900], "#ffd9df", {
    italic: true,
  });
  return c.ops;
}

// tulips tied with a bow
export function mothers() {
  const c = card(1080, 1350, "#fff1e6");
  c.draw("Arch", CUT.arch, "#f9b8a4", { x: 170, y: 90, w: 740, h: 860, viewBox: [100, 100] });
  c.art("Tulips", tulips(["#d7385e", "#ff8fa8", "#3f8a4a"]), { x: 220, y: 110, size: 0.71 });
  c.art("Bow", ribbonBow(["#ffc93c", "#d98f12"]), { x: 380, y: 690, size: 0.32 });
  c.write("Title", "Thank you, Ma", "Instrument Serif", 168, [540, 1120, 1040], "#7a2338", {
    italic: true,
  });
  c.write("Wish", "Happy Mother’s Day", "Geist", 52, [540, 1230, 900], "#a84a5c");
  return c.ops;
}

// faces in a row for the eighth of march
export function womensDay() {
  const c = card(1080, 1080, "#5b2a86");
  for (const [i, [who, ground]] of (
    [
      ["lady", "#ffc93c"],
      ["woman", "#f2719a"],
      ["scarf", "#2fb0a8"],
    ] as const
  ).entries())
    c.photo(who, [60 + i * 330, 130, 300, 470], CUT.arch, ground);
  c.write("Title", "8 MARCH", "Anton", 240, [540, 850, 1000], "#ffc93c", { spacing: 8 });
  c.write(
    "Wish",
    "International Women’s Day",
    "Instrument Serif",
    78,
    [540, 970, 1000],
    "#ffffff",
    { italic: true },
  );
  return c.ops;
}

// a small plant in a large world
export function earthDay() {
  const c = card(1080, 1080, "#e7f3dc");
  c.draw("Earth", oval(540, 1120, 620), "#2f7a4a");
  c.draw("Inner earth", oval(540, 1120, 520), "#3f9a5c");
  c.draw(
    "Sprout",
    [
      ...stroke(
        [
          [540, 620],
          [536, 480],
          [544, 330],
        ],
        (t) => 26 - 10 * t,
      ),
      ...put(leaf(260, 130, 0.8), { x: 542, y: 400, turn: 58 }),
      ...put(leaf(220, 112, 0.8), { x: 540, y: 470, turn: -56 }),
    ],
    "#2f7a4a",
  );
  c.write("Title", "One earth,\nlook after it", "Fraunces", 118, [540, 800, 940], "#ffffff", {
    lineHeight: 1.06,
  });
  c.write("Date", "EARTH DAY  22 APRIL", "Archivo Black", 42, [540, 1020, 900], "#dff5d8", {
    spacing: 6,
  });
  return c.ops;
}
