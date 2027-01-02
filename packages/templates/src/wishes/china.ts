import {
  blossoms,
  crackers,
  dragonBoat,
  goat,
  ingot,
  leaf,
  luckyCloud,
  mooncake,
  rays,
  redLantern,
  riceParcel,
  wheel,
} from "@arture/assets/festive";
import { box, hole, oval, poly, put, ring, soft, stroke, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { firework, specks } from "./parts";

const [RED, DEEP, GOLD, CREAM] = ["#d3241c", "#a3130f", "#ffd27a", "#fff3dd"];

// lanterns over the word for the new year
export function springNight() {
  const c = card(1080, 1350, { colors: ["#b3130f", "#d3241c", "#ee5a2a"], angle: 180 });
  c.draw("Beams", rays(28, 1500, 540, 1350), "#ffffff0d");
  for (const [x, y, size] of [
    [-60, -40, 0.44],
    [770, -90, 0.52],
    [250, -240, 0.36],
  ] as const)
    c.art("Lantern", redLantern(["#ff5a36", "#c8281a", GOLD]), { x, y, size });
  c.art("Cloud", luckyCloud(GOLD), { x: -90, y: 1010, size: 0.34 });
  c.art("Cloud on the right", luckyCloud(GOLD), { x: 850, y: 1010, size: 0.34 });
  c.write("Title", "新年\n快乐", "Ma Shan Zheng", 360, [540, 640, 900], GOLD, { lineHeight: 0.98 });
  c.draw("Ground", box(0, 1140, 1080, 210), DEEP);
  c.write("Wish", "万事如意  阖家幸福", "Noto Sans SC", 50, [540, 1230, 1000], CREAM, {
    spacing: 6,
  });
  c.write("English", "Happy Lunar New Year", "Instrument Serif", 46, [540, 1298, 900], GOLD, {
    italic: true,
  });
  return c.ops;
}

// the word for luck on a turned square, as it is pasted on doors
export function luck() {
  const c = card(1080, 1080, CREAM);
  c.draw("Red square", poly([540, 60], [1020, 540], [540, 1020], [60, 540]), RED);
  c.draw(
    "Gold line",
    [
      ...poly([540, 108], [972, 540], [540, 972], [108, 540]),
      ...hole(poly([540, 120], [960, 540], [540, 960], [120, 540])),
    ],
    GOLD,
  );
  c.write("Title", "福", "Ma Shan Zheng", 560, [540, 728, 700], GOLD, { lineHeight: 1 });
  for (const [x, y] of [
    [90, 96],
    [990, 96],
    [90, 984],
    [990, 984],
  ] as const)
    c.draw("Corner flower", [...wheel(5, put(oval(0, -34, 26, 32), {}), { x, y, r: 0 })], RED);
  return c.ops;
}

// the goat of the year among blossoms
export function goatYear() {
  const c = card(1080, 1350, "#fbe9d0");
  c.draw("Sun", oval(540, 640, 400), RED);
  c.art("Blossoms", blossoms(), { x: -40, y: 20, size: 0.56, turn: 4 });
  c.art("Goat", goat([CREAM, GOLD, RED]), { x: 190, y: 400, size: 0.72 });
  c.art("Cloud", luckyCloud("#c98512"), { x: 10, y: 900, size: 0.28 });
  c.art("Right cloud", luckyCloud("#c98512"), { x: 830, y: 860, size: 0.28 });
  c.write("Title", "羊年大吉", "Ma Shan Zheng", 210, [540, 1230, 1040], RED, { lineHeight: 1.1 });
  c.write("Year", "YEAR OF THE GOAT", "Archivo Black", 40, [540, 1302, 900], "#7a1512", {
    spacing: 6,
  });
  return c.ops;
}

// gold, crackers and a loud wish
export function fortune() {
  const c = card(1080, 1920, "#ffc22e");
  c.draw("Beams", rays(24, 1700, 540, 900), "#ffd05c");
  c.art("Left crackers", crackers([RED, CREAM]), { x: 20, y: -60, size: 0.46 });
  c.art("Right crackers", crackers([RED, CREAM]), { x: 866, y: -60, size: 0.46 });
  c.write("Title", "恭喜\n发财", "ZCOOL KuaiLe", 430, [540, 800, 960], RED, {
    lineHeight: 1.02,
    shadow: { x: 0, y: 14, blur: 0, color: "#ffffff" },
  });
  c.art("Ingots", ingot(["#ff9d1c", "#d9650c", "#ffe7a0"]), { x: 160, y: 1500, size: 0.5 });
  c.art("Second ingot", ingot(["#ff9d1c", "#d9650c", "#ffe7a0"]), { x: 540, y: 1510, size: 0.46 });
  c.art("Front ingot", ingot(["#ffae2e", "#d9650c", "#fff0b8"]), { x: 300, y: 1580, size: 0.62 });
  c.write("Wish", "红包拿来", "Noto Sans SC", 64, [540, 1392, 900], "#8a1510", {
    weight: 900,
    spacing: 12,
  });
  return c.ops;
}

// a full moon, cakes and a quiet wish
export function midAutumn() {
  const c = card(1080, 1350, { colors: ["#0c2340", "#1d4568", "#3f7f8f"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 760], 70, 4, 91, [[200, 130, 680, 680]]), "#ffe9b5");
  c.draw("Moon glow", oval(540, 470, 390), "#ffe9b51f");
  c.draw("Moon", oval(540, 470, 330), "#ffe9b5");
  c.write("Title", "中秋\n快乐", "Ma Shan Zheng", 236, [540, 450, 620], "#12304d", {
    lineHeight: 1.0,
  });
  c.draw("Table", soft(-60, 1090, 1200, 300, 40), "#0a1b31");
  c.art("Cake", mooncake(), { x: 140, y: 830, size: 0.42 });
  c.art("Second cake", mooncake(["#dca24c", "#a6661d", "#f7cf86"]), { x: 570, y: 850, size: 0.4 });
  c.write("Wish", "花好月圆人团圆", "Noto Sans SC", 50, [540, 1240, 960], "#ffe9b5", {
    spacing: 10,
  });
  c.write(
    "English",
    "Under one moon, wherever you are",
    "Instrument Serif",
    46,
    [540, 1306, 900],
    "#bcd6dd",
    { italic: true },
  );
  return c.ops;
}

// the race on the river
export function boats() {
  const c = card(1080, 1080, "#dff0e2");
  c.draw("Sun", oval(540, 400, 250), "#f2711c");
  c.draw(
    "Hills",
    "M0 560C160 440 300 470 430 560C560 420 760 400 880 520C960 480 1030 490 1080 520V760H0Z",
    "#8fc3a0",
  );
  c.art("Boat", dragonBoat(), { x: 60, y: 350, size: 0.56 });
  c.draw("River", box(0, 730, 1080, 350), "#0f6f7f");
  c.draw(
    "Waves",
    times(7, (i) =>
      stroke(
        [
          [(i * 331) % 860, 770 + i * 8],
          [((i * 331) % 860) + 90, 762 + i * 8],
          [((i * 331) % 860) + 190, 772 + i * 8],
        ],
        (t) => 8 * Math.sin(Math.PI * t) + 1,
      ),
    ).flat(),
    "#7fc9c9",
  );
  c.art("Rice parcel", riceParcel(), { x: 20, y: 840, size: 0.24 });
  c.art("Rice parcel on the right", riceParcel(), { x: 892, y: 840, size: 0.24 });
  c.write("Title", "端午安康", "Ma Shan Zheng", 158, [540, 950, 700], CREAM);
  c.write("English", "Dragon Boat Festival", "Geist", 36, [540, 1014, 660], "#c9ece8");
  return c.ops;
}

// lights let go into the dark
export function lanterns() {
  const c = card(1080, 1920, { colors: ["#1a0b2e", "#4b1a4f", "#b0413e"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 900], 60, 4, 77), "#ffd9a8");
  for (const [x, y, s] of [
    [520, 80, 0.5],
    [120, 300, 0.36],
    [800, 520, 0.34],
    [330, 700, 0.3],
    [70, 860, 0.2],
    [620, 860, 0.22],
    [900, 180, 0.2],
    [380, 180, 0.17],
  ] as const)
    c.art("Sky lantern", [
      ["#ffb35c>#ff7a2a", put(soft(0, 0, 500, 620, 170), { x, y, size: s })],
      ["#ffe2a8", put([...oval(250, 560, 190, 52)], { x, y, size: s })],
      ["#fff6d8", put(leaf(150, 90, 0.7), { x: x + 250 * s, y: y + 590 * s, size: s })],
    ]);
  c.draw(
    "Far hills",
    "M0 1500C200 1380 340 1440 520 1500C700 1400 900 1360 1080 1480V1920H0Z",
    "#2a0f2e",
  );
  c.write("Title", "元宵节快乐", "Ma Shan Zheng", 200, [540, 1330, 1060], "#ffe9c2");
  c.write(
    "English",
    "Happy Lantern Festival",
    "Instrument Serif",
    66,
    [540, 1660, 960],
    "#ffcf8a",
    { italic: true },
  );
  c.write("Wish", "灯火可亲  团团圆圆", "Noto Sans SC", 46, [540, 1752, 960], "#ffe9c2", {
    spacing: 8,
  });
  return c.ops;
}

// fireworks for the first of october
export function october() {
  const c = card(1080, 1080, RED);
  for (const [x, y, r] of [
    [150, 170, 150],
    [930, 180, 160],
    [940, 700, 100],
    [140, 730, 110],
  ] as const)
    firework(c, x, y, r, GOLD, 20);
  c.draw("Ring", ring(540, 470, 290, 10), GOLD);
  c.write("Title", "国庆", "Ma Shan Zheng", 230, [540, 550, 560], CREAM);
  c.write("Wish", "国庆节快乐", "Noto Sans SC", 92, [540, 900, 960], GOLD, {
    weight: 900,
    spacing: 16,
  });
  c.write("Date", "10 . 01", "Archivo Black", 44, [540, 990, 600], CREAM, { spacing: 10 });
  return c.ops;
}
