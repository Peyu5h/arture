import {
  blueBead,
  crescent,
  fanous,
  fishBowl,
  hyacinth,
  khatim,
  leaf,
  menorah,
  mosque,
  tiles,
  tulips,
  wheel,
} from "@arture/assets/festive";
import { box, hole, oval, put, round, stroke, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { specks } from "./parts";

// the spring table: hyacinth, goldfish and green shoots
export function nowruz() {
  const c = card(1080, 1350, "#dff3e4");
  c.draw("Sun", oval(540, 560, 380), "#ffd76a");
  c.draw("Table", box(0, 960, 1080, 390), "#1f8a8a");
  c.draw(
    "Cloth edge",
    times(14, (i) => put(oval(0, 0, 40), { x: 30 + i * 80, y: 962 })).flat(),
    "#ffffff",
  );
  c.draw(
    "Shoots",
    times(33, (i) =>
      stroke(
        [
          [420 + i * 8, 900],
          [418 + i * 8, 820],
          [408 + i * 9 - (i % 3) * 6, 690 + (i % 5) * 16],
        ],
        (t) => 7 - 6 * t,
      ),
    ).flat(),
    "#4fa83d",
  );
  c.draw(
    "Dish",
    round(
      [
        [390, 880],
        [710, 880],
        [670, 960],
        [430, 960],
      ],
      5,
    ),
    "#d7261e",
  );
  c.art("Hyacinth", hyacinth(), { x: 60, y: 440, size: 0.48 });
  c.art("Goldfish", fishBowl(), { x: 700, y: 640, size: 0.42 });
  c.write("Title", "نوروز مبارک", "Lalezar", 190, [540, 1180, 1000], "#ffffff", {
    lineHeight: 1.5,
  });
  c.write("English", "Happy Nowruz", "Instrument Serif", 66, [540, 1290, 900], "#ffe7a0", {
    italic: true,
  });
  return c.ops;
}

// tulips on blue, like a painted tile
export function nowruzTile() {
  const c = card(1080, 1080, "#1c3f94");
  c.draw("Frame", [...box(40, 40, 1000, 1000), ...hole(box(56, 56, 968, 968))], "#ffffff");
  c.draw(
    "Corners",
    [
      [40, 40],
      [1040, 40],
      [40, 1040],
      [1040, 1040],
    ].flatMap(([x, y]) => wheel(16, leaf(110, 46, 1), { x: x!, y: y!, r: 30 })),
    "#2fb0c7",
  );
  c.art("Tulips", tulips(["#e4253a", "#ff8a7a", "#7fd0c0"]), { x: 280, y: 80, size: 0.58 });
  c.write("Title", "سال نو مبارک", "Aref Ruqaa", 140, [540, 910, 740], "#ffffff", {
    lineHeight: 1.5,
  });
  return c.ops;
}

// one line of kufic on sand
export function eidArabic() {
  const c = card(1080, 1080, "#f3e3c3");
  c.draw("Moon", put(crescent(0, 0, 360, 0.16), { x: 540, y: 480, turn: -50 }), "#c98a2a");
  c.draw("Star", khatim(790, 250, 66), "#0f5c5c");
  c.write("Title", "عيد\nمبارك", "Reem Kufi", 210, [520, 460, 540], "#0f5c5c", { lineHeight: 1.0 });
  c.write("Wish", "كل عام وأنتم بخير", "Reem Kufi", 112, [540, 980, 980], "#8a5a14", {
    lineHeight: 1.4,
  });
  return c.ops;
}

// a street of lanterns
export function ramadanArabic() {
  const c = card(1080, 1920, { colors: ["#1a1440", "#4a2a6e", "#c0596a"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 1000], 80, 4, 23), "#ffe9b5");
  c.art("Large lantern", fanous(), { x: 330, y: -30, size: 0.86 });
  c.art("Left lantern", fanous(), { x: -20, y: -60, size: 0.56 });
  c.art("Right lantern", fanous(), { x: 800, y: -20, size: 0.52 });
  c.art("Mosque", mosque("#150f33", "#ffcf7a"), { x: -100, y: 760, size: 0.8 });
  c.draw("Ground", box(0, 1470, 1080, 450), "#150f33");
  c.write("Title", "رمضان كريم", "Aref Ruqaa", 210, [540, 1710, 1040], "#ffe9b5", {
    lineHeight: 1.5,
  });
  c.write("English", "Ramadan Kareem", "Instrument Serif", 72, [540, 1850, 900], "#e7b6c0", {
    italic: true,
  });
  return c.ops;
}

// a glass bead against the evil eye, for a turkish bayram
export function bayram() {
  const c = card(1080, 1350, "#0e7c86");
  c.art("Pattern", tiles(1080, 1350, 180, "#138a95"));
  c.art("Bead", blueBead(), { x: 190, y: -60, size: 0.88 });
  c.write("Title", "İyi Bayramlar", "Playfair Display", 150, [540, 1110, 1040], "#ffffff", {
    italic: true,
  });
  c.write("Wish", "Sevdiklerinizle nice bayramlara", "Lora", 56, [540, 1212, 960], "#ffe7a0");
  return c.ops;
}

// eight lights and the one that lights them
export function hanukkah() {
  const c = card(1080, 1350, { colors: ["#0c1c4a", "#1f3f94"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 960], 80, 4, 83), "#cfe0ff");
  c.draw("Glow", oval(540, 400, 400), "#ffe9b518");
  c.art("Menorah", menorah(), { x: 100, y: 130, size: 0.8 });
  c.write("Title", "Happy\nHanukkah", "DM Serif Display", 190, [540, 1090, 1000], "#ffffff", {
    lineHeight: 0.98,
  });
  return c.ops;
}
