import {
  elephant,
  ketupat,
  krathong,
  leaf,
  rays,
  splash,
  star,
  starLantern,
  tiles,
} from "@arture/assets/festive";
import { box, oval, put, round, stroke, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { specks } from "./parts";

// water everywhere
export function songkran() {
  const c = card(1080, 1080, "#0b86ac");
  c.draw("Beams", rays(28, 1100, 540, 540), "#1592b8");
  c.draw("Splash", splash(560, 650, 330, 12), "#ffffff");
  c.art("Elephant", elephant(), { x: 150, y: 300, size: 0.69 });
  c.draw(
    "Drops",
    [
      [90, 420, 20],
      [150, 330, 30],
      [230, 250, 22],
      [330, 300, 16],
      [960, 400, 26],
      [1000, 520, 16],
    ].flatMap(([x, y, s]) => put(leaf(s! * 3, s! * 1.7, 1, 0.25), { x: x!, y: y!, turn: 20 })),
    "#ffffff",
  );
  c.write("Title", "สุขสันต์วันสงกรานต์", "Mitr", 104, [540, 180, 1040], "#ffffff");
  c.draw("Band", "M0 962H1080V1080H0Z", "#d8265f");
  c.write("English", "HAPPY SONGKRAN", "Archivo Black", 54, [540, 1040, 900], "#ffffff", {
    spacing: 6,
  });
  return c.ops;
}

// a small boat of flowers let go on the river
export function loyKrathong() {
  const c = card(1080, 1920, { colors: ["#0d1436", "#2a2a6e", "#6a4a94"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 900], 90, 4, 33), "#ffe9b5");
  c.draw("Moon", oval(540, 560, 230), "#fff0c4");
  c.draw("River", box(0, 1060, 1080, 860), "#131a4a");
  c.draw(
    "Light on the water",
    times(11, (i) =>
      put(oval(0, 0, 250 - i * 17, 9), { x: 540 + (i % 2 ? 16 : -16), y: 1100 + i * 44 }),
    ).flat(),
    "#fff0c433",
  );
  c.art("Krathong", krathong(), { x: 140, y: 760, size: 0.8 });
  c.art("Far krathong", krathong(), { x: 20, y: 980, size: 0.2 });
  c.art("Another far krathong", krathong(), { x: 860, y: 1000, size: 0.18 });
  c.write("Title", "สุขสันต์\nวันลอยกระทง", "Charm", 150, [540, 1580, 1000], "#ffe9b5", {
    lineHeight: 1.25,
  });
  c.write("English", "Happy Loy Krathong", "Instrument Serif", 62, [540, 1850, 900], "#c9c4f0", {
    italic: true,
  });
  return c.ops;
}

// woven rice cakes for the end of the fast
export function lebaran() {
  const c = card(1080, 1350, "#0f6b4a");
  c.art("Pattern", tiles(1080, 1350, 180, "#14784f"));
  c.draw(
    "Hanging threads",
    [
      [250, 300],
      [540, 220],
      [830, 300],
    ].flatMap(([x, y]) =>
      stroke(
        [
          [x!, -10],
          [x!, y! + 40],
        ],
        6,
      ),
    ),
    "#ffe7a0",
  );
  c.art("Ketupat", ketupat(), { x: 300, y: 130, size: 0.6 });
  c.art("Left ketupat", ketupat(["#ffc93c", "#d98f12", "#fff0b8"]), { x: 90, y: 250, size: 0.4 });
  c.art("Right ketupat", ketupat(["#ffc93c", "#d98f12", "#fff0b8"]), { x: 670, y: 250, size: 0.4 });
  c.write("Small line", "Selamat Hari Raya", "Pacifico", 104, [540, 960, 1000], "#ffe7a0");
  c.write("Title", "IDUL FITRI", "Anton", 210, [540, 1180, 1000], "#ffffff", { spacing: 6 });
  c.write("Wish", "Mohon maaf lahir dan batin", "Geist", 46, [540, 1270, 900], "#cdeedd");
  return c.ops;
}

// red and white for the seventeenth of august
export function merdeka() {
  const c = card(1080, 1080, "#ffffff");
  c.draw("Red half", box(0, 0, 1080, 560), "#d7141a");
  c.draw(
    "Ribbon",
    round(
      [
        [-20, 470],
        [200, 400],
        [420, 470],
        [660, 560],
        [900, 480],
        [1100, 430],
        [1100, 620],
        [900, 670],
        [660, 750],
        [420, 660],
        [200, 590],
        [-20, 660],
      ],
      6,
    ),
    "#d7141a",
  );
  c.draw(
    "Ribbon shade",
    round(
      [
        [-20, 650],
        [200, 582],
        [420, 652],
        [660, 742],
        [900, 662],
        [1100, 612],
        [1100, 640],
        [900, 690],
        [660, 770],
        [420, 680],
        [200, 610],
        [-20, 680],
      ],
      6,
    ),
    "#a60d12",
  );
  c.write("Small line", "DIRGAHAYU", "Anton", 120, [540, 200, 1000], "#ffffff", { spacing: 14 });
  c.write("Title", "INDONESIA", "Anton", 236, [540, 430, 1040], "#ffffff");
  c.write("Date", "17 Agustus 1945", "Archivo Black", 76, [540, 900, 1000], "#d7141a");
  c.write("Wish", "Bersatu, berdaulat, sejahtera", "Geist", 46, [540, 980, 900], "#5a1013");
  return c.ops;
}

// fourteen points for malaysia day
export function hariMerdeka() {
  const c = card(1080, 1350, "#0a2a6b");
  c.draw("Beams", rays(28, 1500, 540, 540), "#123880");
  c.draw(
    "Red ribbon",
    times(4, (i) =>
      stroke(
        [
          [-40, 1180 + i * 60],
          [360, 1130 + i * 60],
          [760, 1200 + i * 60],
          [1120, 1150 + i * 60],
        ],
        30,
      ),
    ).flat(),
    "#d7141a",
  );
  c.draw(
    "White ribbon",
    times(3, (i) =>
      stroke(
        [
          [-40, 1210 + i * 60],
          [360, 1160 + i * 60],
          [760, 1230 + i * 60],
          [1120, 1180 + i * 60],
        ],
        30,
      ),
    ).flat(),
    "#ffffff",
  );
  c.draw("Star", star(540, 460, 380, 14, 0.62), "#ffcc00");
  c.write("Date", "31", "Anton", 260, [540, 520, 400], "#0a2a6b");
  c.write("Month", "OGOS", "Anton", 92, [540, 620, 400], "#0a2a6b", { spacing: 8 });
  c.write("Title", "Selamat Hari\nMerdeka", "Archivo Black", 124, [540, 960, 1020], "#ffffff", {
    lineHeight: 1.05,
  });
  return c.ops;
}

// a parol in every window
export function paskong() {
  const c = card(1080, 1350, { colors: ["#4a0f2e", "#a81f3c"], angle: 180 });
  c.draw("Lights", specks([0, 0, 1080, 860], 80, 7, 19), "#ffc93c");
  c.art("Parol", starLantern(["#ffc93c", "#ffffff", "#2f9e7a"]), { x: 230, y: 60, size: 0.69 });
  c.art("Left parol", starLantern(["#2f9e7a", "#ffc93c", "#ff6f5e"]), {
    x: 10,
    y: 480,
    size: 0.28,
  });
  c.art("Right parol", starLantern(["#ff6f5e", "#ffffff", "#ffc93c"]), {
    x: 820,
    y: 480,
    size: 0.28,
  });
  c.draw("Base", box(0, 940, 1080, 410), "#2c0a1e");
  c.write("Title", "Maligayang\nPasko", "Pacifico", 158, [540, 1100, 1020], "#ffe9b5", {
    lineHeight: 1.1,
  });
  return c.ops;
}
