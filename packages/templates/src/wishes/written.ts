import { flame, leaf, wheel } from "@arture/assets/festive";
import { dice, type Ink, oval, type Pt, put, round } from "@arture/assets/pen";
import { card } from "../festive/card";
import { DIWALI, SHUBH, TWENTY_SIX } from "../festive/spots";

const pairs = (list: string, x: number, y: number): Pt[] =>
  [...list.matchAll(/(\d+) (\d+)/g)].map(([, a, b]) => [x + Number(a), y + Number(b)]);

// clay lamps on a dark floor, set down one by one until they say it
export function lampWord() {
  const c = card(1080, 1350, "#2a0d10");
  const powder: [string, number, number][] = [
    ["#8c1d3f", 470, 24],
    ["#c8472a", 400, 24],
    ["#e59a2c", 330, 20],
    ["#7a1f57", 262, 16],
    ["#e07a2a", 196, 12],
  ];
  c.group("Rangoli", () => {
    for (const y of [-60, 1410])
      for (const [color, r, n] of powder)
        c.draw("Powder", wheel(n, leaf(150, 92, 0.3), { x: 540, y, r: r - 110 }), color);
  });
  c.surface("grain", 0.5, "multiply");
  c.draw(
    "Dark room",
    "M0 0H1080V1350H0Z",
    {
      ...{ colors: ["#1b060a00", "#1b060ae6"], radial: true },
    },
    { blend: "multiply" },
  );
  c.draw("Dark edges", "M0 0H1080V1350H0Z", {
    ...{ colors: ["#14040af2", "#14040a66", "#14040a66", "#14040af2"], angle: 180 },
  });
  const at = [...pairs(SHUBH, 186, 130), ...pairs(DIWALI, 90, 600)];
  const any = dice(7);
  const turns = at.map(() => any.from(-22, 22));
  const all = (shape: Ink, size = 1) =>
    at.flatMap(([x, y], i) => put(shape, { x, y, size, turn: turns[i] }));
  const cup = round([
    [0, -20],
    [7, -12],
    [15, -4],
    [15, 8],
    [7, 16],
    [-7, 16],
    [-15, 8],
    [-15, -4],
    [-7, -12],
  ]);
  const light = { blend: "screen" };
  c.draw("Light on the floor", all(oval(0, 0, 60)), "#ff6a12", {
    ...light,
    blur: 46,
    opacity: 0.55,
  });
  c.draw("Shadows", all(cup, 1.1), "#0a0204", { blur: 5, opacity: 0.8 });
  c.draw("Lamps", all(cup), "#9c3f22");
  c.draw("Rims", all(cup, 0.86), "#e07c41");
  c.draw("Oil", all(cup, 0.7), "#4a1508");
  c.draw("Glow", all(oval(0, -12, 17)), "#ffa21f", { ...light, blur: 9 });
  c.draw("Flames", all(flame(25, 11), 1), "#fff6d2");
  c.write(
    "Blessing",
    "दीपों का यह पर्व आपके घर\nसुख, शांति और समृद्धि लाए",
    "Tiro Devanagari Hindi",
    44,
    [540, 1084, 900],
    "#ffdca6",
    { lineHeight: 1.4 },
  );
  c.write("From", "शर्मा परिवार, जयपुर", "Tiro Devanagari Hindi", 32, [540, 1250, 800], "#f0a860");
  return c.ops;
}

// the word stands in the middle of it: colour thrown from behind, and some of it over the front
export function thrown() {
  const c = card(1080, 1350, "#fffbf2");
  const puff = (name: string, file: Parameters<typeof c.cut>[1], at: Pt, wide: number, turn = 0) =>
    c.cut(name, file, at, wide, { rotation: turn });
  puff("Blue colour", "burst-blue", [820, 420], 1150, -35);
  puff("Green colour", "burst-green", [300, 1010], 1150, 172);
  puff("Pink colour", "burst-pink", [270, 430], 1150, 195);
  puff("Yellow colour", "burst-yellow", [800, 960], 1250, -12);
  c.write("Title", "होली", "Tillana", 416, [520, 776, 1080], "#2a0f5c", { lineHeight: 1 });
  puff("Pink over the word", "burst-pink", [860, 870], 700, 15);
  puff("Yellow over the word", "burst-yellow", [230, 860], 760, 0);
  c.write("Saying", "बुरा न मानो", "Tillana", 96, [540, 210, 900], "#2a0f5c");
  c.write("From", "रंग, गुलाल और ढेर सारा प्यार", "Tillana", 50, [540, 1200, 900], "#2a0f5c");
  c.write("Name", "वर्मा परिवार की ओर से", "Tiro Devanagari Hindi", 34, [540, 1270, 900], "#2a0f5c");
  return c.ops;
}

// a brother's rakhi under one light, and its thread runs on into the words
export function thread() {
  const c = card(1080, 1080, "#0b0605");
  c.scene("Photo", "rakhi-thread", [0, 0, 1080, 1080], [0.42, 0.4, 1.15]);
  c.draw("Shade", "M0 0H1080V1080H0Z", {
    ...{ colors: ["#0b060500", "#0b060500", "#0b0605f2"], angle: 180 },
  });
  c.write("Title", "रक्षाबंधन", "Jaini", 250, [540, 880, 1020], "#ffe2b0", { lineHeight: 1 });
  c.write(
    "Wish",
    "भाई-बहन के प्यार का पर्व मुबारक हो",
    "Tiro Devanagari Hindi",
    42,
    [540, 985, 960],
    "#f0a25c",
  );
  return c.ops;
}

// the new moon seen first, and the greeting hung on it
export function firstMoon() {
  const c = card(1080, 1920, "#10142c");
  c.scene("Sky", "moon-dusk", [0, 0, 1080, 1920], [0.38, 0.56, 1.9]);
  c.write("Title", "عید مبارک", "Gulzar", 330, [540, 1250, 1060], "#fff3da");
  c.write("English", "Eid Mubarak", "Cormorant Garamond", 74, [540, 1560, 900], "#f3c9a5", {
    italic: true,
  });
  c.write("From", "From the Ansari family, Lucknow", "Outfit", 34, [540, 1640, 900], "#d9c9d4");
  return c.ops;
}

// seen through the arch of a mosque at dusk
export function arch() {
  const c = card(1080, 1350, "#0e1719");
  c.scene("Photo", "mosque-arch", [0, 0, 1080, 1350], [0.5, 0.62, 1]);
  c.write("Title", "ईद मुबारक", "Jaini", 262, [540, 1146, 1060], "#f4e3bd", { lineHeight: 1 });
  c.write(
    "Wish",
    "खुशियाँ, अमन और बरकत आपके घर रहें",
    "Tiro Devanagari Hindi",
    42,
    [540, 1256, 960],
    "#9fc3c4",
  );
  return c.ops;
}

// the parade from high above: a few hundred people stand in rows and make the day
export function parade() {
  const c = card(1080, 1350, "#efe6d4");
  c.surface("paper", 0.22, "multiply");
  const at = pairs(TWENTY_SIX, 90, 110);
  const any = dice(11);
  const band = (from: number, to: number) => at.filter(([, y]) => y >= from && y < to);
  const people = (list: Pt[], shape: Ink) =>
    list.flatMap(([x, y]) => put(shape, { x, y, size: 1.15 }));
  const long = round([
    [-9, -4],
    [0, -9],
    [38, 20],
    [44, 34],
    [30, 32],
    [-4, 10],
  ]);
  c.draw("Long shadows", people(at, long), "#4a3a2a", { opacity: 0.42, blur: 1.5 });
  const bands: [string, number, number, string, string][] = [
    ["Saffron row", 0, 390, "#f07a16", "#ffb066"],
    ["White row", 390, 670, "#f7f4ec", "#ffffff"],
    ["Green row", 670, 1100, "#12773a", "#4fb473"],
  ];
  for (const [name, from, to, coat, cap] of bands) {
    const row = band(from, to);
    c.draw(name, people(row, oval(0, 0, 12.5, 8.5)), coat);
    c.draw("Arms", people(row, [...oval(-11, 2, 3.4, 5), ...oval(11, 2, 3.4, 5)]), coat);
    c.draw("Heads", people(row, oval(0, 0, 6)), "#3a241a");
    c.draw(
      "Caps",
      row.flatMap(([x, y]) => (any.next() > 0.35 ? oval(x, y - 0.5, 6.2) : [])),
      cap,
    );
  }
  c.write("Day", "गणतंत्र दिवस", "Khand", 150, [110, 1130, 860], "#14275f", {
    align: "left",
    lineHeight: 1,
  });
  c.write("Wish", "26 जनवरी की हार्दिक शुभकामनाएँ", "Khand", 56, [110, 1210, 860], "#14275f", {
    align: "left",
  });
  c.write("From", "शास्त्री नगर मित्र मंडल", "Khand", 40, [110, 1272, 860], "#a3541a", {
    align: "left",
  });
  return c.ops;
}
