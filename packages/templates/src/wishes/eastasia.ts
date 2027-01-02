import {
  blossoms,
  daruma,
  koi,
  leaf,
  luckyPouch,
  paperFan,
  rays,
  wheel,
} from "@arture/assets/festive";
import { box, oval, put, ring, round, soft, stroke, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { specks } from "./parts";

const _waves = (w: number, y: number, rows: number, r: number) =>
  times(rows, (j) =>
    times(Math.ceil(w / r) + 1, (i) => {
      const [x, yy] = [i * r * 2 - (j % 2 ? r : 0), y + j * r * 0.5];
      return [0, 1, 2].flatMap((k) => ring(x, yy, r * (1 - k * 0.3), r * 0.09));
    }).flat(),
  ).flat();

// the first sun of the year
export function newYearSun() {
  const c = card(1080, 1350, "#fbf3e2");
  c.draw("Sun", oval(540, 500, 330), "#d7261e");
  c.art("Fan", paperFan(), { x: 250, y: 470, size: 0.48 });
  c.draw(
    "Cloud bands",
    [
      [60, 300, 420],
      [640, 700, 400],
      [20, 760, 300],
    ].flatMap(([x, y, w]) => soft(x!, y!, w!, 34, 17)),
    "#e5c27a",
  );
  c.write(
    "Title",
    "あけまして\nおめでとう\nございます",
    "Kaisei Tokumin",
    122,
    [540, 980, 1000],
    "#3a1a16",
    { lineHeight: 1.16 },
  );
  return c.ops;
}

// a round doll that gets up again
export function darumaLuck() {
  const c = card(1080, 1080, "#ffd23f");
  c.draw("Beams", rays(30, 1100, 540, 540), "#ffdb63");
  c.art("Daruma", daruma(), { x: 240, y: 130, size: 0.75 });
  c.write("Title", "HAPPY NEW YEAR", "Archivo Black", 92, [540, 960, 1000], "#a51414");
  c.write(
    "Wish",
    "Seven times down, eight times up",
    "Instrument Serif",
    52,
    [540, 1032, 900],
    "#7a1512",
    { italic: true },
  );
  return c.ops;
}

// koi flying over the roofs on children's day
export function kodomo() {
  const c = card(1080, 1350, { colors: ["#5cc0ea", "#d7f1fb"], angle: 180 });
  c.draw(
    "Clouds",
    [
      [80, 260, 1],
      [720, 170, 0.8],
      [620, 1020, 1.1],
    ].flatMap(([x, y, s]) =>
      [soft(0, 40, 300, 60, 30), oval(110, 40, 60), oval(190, 46, 46)].flatMap((ink) =>
        put(ink, { x: x!, y: y!, size: s! }),
      ),
    ),
    "#ffffff",
  );
  c.draw("Pole", soft(118, 90, 18, 1300, 9), "#c98a4a");
  c.draw(
    "Pole wheel",
    [...oval(127, 90, 34), ...wheel(8, leaf(44, 18, 1), { x: 127, y: 90, r: 30 })],
    "#f3b63a",
  );
  c.art("Black koi", koi(["#223047", "#ffffff", "#f3b63a"]), { x: 130, y: 210, size: 0.64 });
  c.art("Red koi", koi(["#d7261e", "#ffffff", "#ffc93c"]), { x: 130, y: 520, size: 0.54 });
  c.art("Blue koi", koi(), { x: 130, y: 790, size: 0.44 });
  c.write("Title", "Children’s Day", "Pacifico", 142, [540, 1200, 980], "#1d3f74");
  c.write("Date", "MAY 5  KOINOBORI", "Archivo Black", 40, [540, 1278, 900], "#a51414", {
    spacing: 6,
  });
  return c.ops;
}

// cherry blossom and very little else
export function hanami() {
  const c = card(1080, 1920, "#fde7ec");
  c.draw("Moon", oval(660, 620, 330), "#fff8f9");
  c.art("Blossoms", blossoms(["#5a3a36", "#f7a8bd", "#c8506f", "#ffd1dc"]), {
    x: -80,
    y: 60,
    size: 1,
  });
  c.draw(
    "Falling petals",
    [
      [200, 1000, 20],
      [420, 1120, 80],
      [760, 1060, 140],
      [880, 1260, 30],
      [140, 1300, 110],
    ].flatMap(([x, y, t]) => put(leaf(44, 30, 0.6), { x: x!, y: y!, turn: t! })),
    "#f7a8bd",
  );
  c.write("Title", "Hanami", "Instrument Serif", 300, [540, 1560, 1000], "#6b2438", {
    italic: true,
  });
  c.write("Wish", "Come and sit under the cherry trees", "Geist", 46, [540, 1670, 940], "#8a4658");
  return c.ops;
}

// a pouch of luck for the new year in korea
export function seollal() {
  const c = card(1080, 1350, "#f7efe0");
  c.draw("Colour bands", box(0, 0, 216, 120), "#d7261e");
  c.draw("Blue band", box(216, 0, 216, 120), "#2a63c4");
  c.draw("Yellow band", box(432, 0, 216, 120), "#ffc93c");
  c.draw("White band", box(648, 0, 216, 120), "#ffffff");
  c.draw("Green band", box(864, 0, 216, 120), "#2f9e6a");
  c.draw("Round", oval(540, 560, 360), "#2a63c4");
  c.art("Pouch", luckyPouch(), { x: 230, y: 180, size: 0.72 });
  c.write("Title", "새해 복\n많이 받으세요", "Black Han Sans", 158, [540, 1100, 1020], "#a51414", {
    lineHeight: 1.1,
  });
  return c.ops;
}

// rice cakes under the harvest moon
export function chuseok() {
  const c = card(1080, 1080, { colors: ["#1a2a5a", "#3f4f94"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 560], 50, 4, 61, [[170, 60, 740, 720]]), "#ffe9b5");
  c.draw("Moon", oval(540, 420, 340), "#ffd76a");
  c.draw("Table", box(0, 760, 1080, 320), "#6b2a1e");
  const cake = (x: number, y: number, c1: string) => {
    const ink = round(
      [
        [0, 90],
        [60, 20],
        [150, 0],
        [240, 20],
        [300, 90],
        [230, 124],
        [150, 132],
        [70, 124],
      ],
      6,
    );
    c.draw("Songpyeon", put(ink, { x, y }), c1);
    c.draw(
      "Songpyeon fold",
      put(
        stroke(
          [
            [24, 82],
            [150, 34],
            [276, 82],
          ],
          (t) => 9 * Math.sin(Math.PI * t) + 2,
        ),
        { x, y },
      ),
      "#00000026",
    );
  };
  cake(160, 640, "#f7b9c6");
  cake(620, 640, "#b7d98a");
  cake(390, 620, "#fff6e6");
  cake(260, 700, "#b7d98a");
  cake(520, 700, "#f7b9c6");
  c.write("Title", "즐거운 추석\n보내세요", "Black Han Sans", 128, [540, 380, 620], "#1a2a5a", {
    lineHeight: 1.12,
  });
  c.write("English", "Happy Chuseok", "Instrument Serif", 78, [540, 990, 900], "#ffe9b5", {
    italic: true,
  });
  return c.ops;
}
