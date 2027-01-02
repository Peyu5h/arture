import {
  crescent,
  dates,
  fanous,
  hennaHand,
  minar,
  rays,
  star,
  tiles,
  truckFlower,
} from "@arture/assets/festive";
import { box, hole, oval, put, soft, times } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";
import { specks } from "./parts";

const [GREEN, DARK, CREAM, GOLD] = ["#0b6b3a", "#06402a", "#fdf7e6", "#f2c14e"];
const URDU = "Noto Nastaliq Urdu";

// the minaret at night
export function azadi() {
  const c = card(1080, 1350, { colors: ["#04261a", "#0b6b3a", "#3fa35f"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 720], 70, 4, 15, [[30, 60, 1020, 420]]), CREAM);
  c.draw("Moon", put(crescent(0, 0, 130, 0.34), { x: 830, y: 560, turn: -30 }), CREAM);
  c.draw("Moon star", star(900, 512, 46, 5, 0.42, 10), CREAM);
  c.art("Minaret", minar(), { x: 330, y: 470, size: 0.54 });
  c.draw(
    "Trees",
    times(20, (i) =>
      i > 7 && i < 13 ? [] : oval(10 + i * 56, 1240, 56, 70 + (i % 3) * 14),
    ).flat(),
    DARK,
  );
  c.draw("Ground", box(0, 1250, 1080, 100), DARK);
  c.write("Title", "جشنِ آزادی مبارک", URDU, 112, [540, 260, 1000], CREAM, { lineHeight: 2.2 });
  c.write("Date", "14 AUGUST", "Archivo Black", 50, [540, 1318, 900], CREAM, { spacing: 8 });
  return c.ops;
}

// a photo inside green rings
export function azadiPhoto() {
  const c = card(1080, 1080, GREEN);
  c.art("Pattern", tiles(1080, 1080, 180, "#0f7a44"));
  c.draw("Ring", oval(540, 420, 350), CREAM);
  c.draw("Inner ring", oval(540, 420, 330), GREEN);
  c.photo("woman", [230, 110, 620, 620], CUT.round, "#dff0e2");
  c.draw("Name plate", soft(220, 700, 640, 110, 55), CREAM);
  c.write("Name", "Ayesha Siddiqui", "DM Serif Display", 60, [540, 776, 600], DARK);
  c.write("Title", "یومِ آزادی مبارک", URDU, 84, [540, 930, 900], CREAM, { lineHeight: 2.1 });
  return c.ops;
}

// painted like the back of a truck
export function truckEid() {
  const c = card(1080, 1350, "#0e3f7a");
  c.draw("Frame", [...box(0, 0, 1080, 1350), ...hole(soft(54, 54, 972, 1242, 40))], "#e4253a");
  c.draw(
    "Frame dots",
    [
      ...times(20, (i) => [...oval(27 + i * 54, 27, 11), ...oval(27 + i * 54, 1323, 11)]).flat(),
      ...times(23, (i) => [...oval(27, 81 + i * 54, 11), ...oval(1053, 81 + i * 54, 11)]).flat(),
    ],
    "#ffc31f",
  );
  c.art("Large flower", truckFlower(), { x: 190, y: 110, size: 0.7 });
  c.art("Left flower", truckFlower(["#ffc31f", "#e4253a", "#18a07a", "#e4253a"]), {
    x: 30,
    y: 960,
    size: 0.32,
  });
  c.art("Right flower", truckFlower(["#ffc31f", "#e4253a", "#18a07a", "#e4253a"]), {
    x: 730,
    y: 960,
    size: 0.32,
  });
  c.draw("Plate", soft(150, 800, 780, 250, 60), "#ffc31f");
  c.draw(
    "Plate line",
    [...soft(164, 814, 752, 222, 48), ...hole(soft(172, 822, 736, 206, 42))],
    "#e4253a",
  );
  c.write("Title", "عید مبارک", URDU, 120, [540, 950, 700], "#0e3f7a", { lineHeight: 2.0 });
  c.write("English", "EID MUBARAK", "Archivo Black", 42, [540, 1180, 420], "#ffffff", {
    spacing: 4,
    lineHeight: 1.1,
  });
  return c.ops;
}

// the night before, hands red with henna
export function chaandRaat() {
  const c = card(1080, 1920, { colors: ["#3a0d3f", "#8a1f5a"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 800], 70, 4, 55), "#ffd9a8");
  c.draw("Moon", put(crescent(0, 0, 200, 0.24), { x: 540, y: 320 }), GOLD);
  c.art("Left hand", hennaHand(["#f0c29a", "#7a1f12"]), { x: 20, y: 640, size: 0.72, turn: -8 });
  c.art(
    "Right hand",
    hennaHand(["#f0c29a", "#7a1f12"]).map(([fill, ink]) => [
      fill,
      put(ink, { x: 760, flip: true, turn: 180 }),
    ]),
    { x: 513, y: 590, size: 0.72, turn: 8 },
  );
  c.write("Title", "چاند رات مبارک", URDU, 128, [540, 1580, 1040], GOLD, { lineHeight: 2.1 });
  c.write("English", "Chaand Raat Mubarak", "Instrument Serif", 72, [540, 1790, 960], "#ffe1ec", {
    italic: true,
  });
  return c.ops;
}

// lantern light and a bowl of dates
export function ramadan() {
  const c = card(1080, 1350, "#103b4a");
  c.art("Pattern", tiles(1080, 1350, 180, "#16485a"));
  c.draw("Arch", CUT.arch, "#f6ead0", { x: 110, y: 90, w: 860, h: 1180, viewBox: [100, 100] });
  c.draw("Inner arch", CUT.arch, "#0c2d3a", {
    x: 134,
    y: 118,
    w: 812,
    h: 840,
    viewBox: [100, 100],
  });
  c.draw("Moon", put(crescent(0, 0, 100, 0.3), { x: 360, y: 440, turn: -20 }), GOLD);
  c.art("Lantern", fanous(), { x: 420, y: 200, size: 0.5 });
  c.art("Dates", dates(), { x: 300, y: 660, size: 0.54 });
  c.write("Title", "رمضان مبارک", URDU, 110, [540, 1090, 760], "#0c2d3a", { lineHeight: 2.0 });
  c.write("English", "Ramadan Mubarak", "Fraunces", 48, [540, 1218, 700], "#8a5a14");
  return c.ops;
}
