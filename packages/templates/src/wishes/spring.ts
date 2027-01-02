import { dhol, fields, gudi, kalash, leaf, rod, sheaf, toran, wheel } from "@arture/assets/festive";
import { box, oval, poly, put, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { HINDI } from "./parts";

// the raised cloth against a morning sky
export function padwa() {
  const c = card(1080, 1350, { colors: ["#ff8f3a", "#ffc262", "#ffe9b8"], angle: 180 });
  c.draw("Sun", oval(760, 480, 250), "#fff1c4");
  c.draw(
    "House",
    [...box(0, 760, 470, 590), ...times(6, (i) => oval(40 + i * 80, 764, 44, 30)).flat()],
    "#a83a2a",
  );
  c.draw(
    "House windows",
    [
      [90, 860],
      [280, 860],
      [90, 1040],
      [280, 1040],
    ].flatMap(([x, y]) =>
      poly([x!, y! + 110], [x!, y! + 40], [x! + 45, y!], [x! + 90, y! + 40], [x! + 90, y! + 110]),
    ),
    "#ffd98a",
  );
  c.art("Gudi", gudi(["#0f7f5f", "#ffc02e"]), { x: 520, y: 170, size: 0.72 });
  c.art("Garland", toran(1120, 4), { x: -20, y: -60 });
  c.draw("Ground", box(0, 1000, 1080, 350), "#6b1220");
  c.write("Title", "गुढीपाडवा", "Yatra One", 168, [540, 1176, 1040], "#ffe9b8");
  c.write("Wish", "नववर्षाच्या हार्दिक शुभेच्छा", HINDI, 60, [540, 1290, 960], "#ffc262");
  return c.ops;
}

// mango leaves and six tastes, for the south
export function ugadi() {
  const c = card(1080, 1080, "#f6f0dc");
  c.draw(
    "Leaves",
    times(15, (i) =>
      put(leaf(320 - Math.abs(i - 7) * 14, 92, 0.85), {
        x: 540 + (i - 7) * 80,
        y: -20,
        turn: 180 - (i - 7) * 3,
      }),
    ).flat(),
    { colors: ["#1f5f2a", "#4f9a3b"], angle: 180 },
  );
  c.draw(
    "Leaf ribs",
    times(15, (i) =>
      put(rod([0, 0], [0, -250 + Math.abs(i - 7) * 12], 4), {
        x: 540 + (i - 7) * 80,
        y: -20,
        turn: 180 - (i - 7) * 3,
      }),
    ).flat(),
    "#b9d977",
  );
  c.art("Pot", kalash(), { x: 690, y: 560, size: 0.4 });
  c.write("Title", "ఉగాది", "Ramaraja", 300, [70, 620, 800], "#b3122b", {
    align: "left",
    lineHeight: 1.5,
  });
  c.write("Telugu", "ఉగాది శుభాకాంక్షలు", "Tiro Telugu", 62, [76, 760, 640], "#1f5f2a", {
    align: "left",
  });
  c.write("Kannada", "ಯುಗಾದಿ ಹಬ್ಬದ ಶುಭಾಶಯಗಳು", "Tiro Kannada", 46, [76, 850, 640], "#1f5f2a", {
    align: "left",
  });
  c.write("English", "A sweet and honest new year", "Geist", 36, [76, 960, 640], "#6b5a3a", {
    align: "left",
  });
  return c.ops;
}

// gold fields and a drum
export function baisakhi() {
  const c = card(1080, 1350, { colors: ["#ffd35c", "#ffb02e"], angle: 180 });
  c.draw("Sun", oval(540, 760, 330), "#fff1c4");
  c.art("Fields", fields(1080, 560, ["#e59a12", "#c97f0d", "#6e4406"]), { y: 830 });
  c.art("Left sheaf", sheaf(), { x: -130, y: 520, size: 0.62 });
  c.art("Right sheaf", sheaf(), { x: 590, y: 520, size: 0.62 });
  c.art("Drum", dhol(), { x: 210, y: 690, size: 0.55, turn: -10 });
  c.write("Title", "ਵਿਸਾਖੀ", "Baloo Paaji 2", 250, [540, 300, 1040], "#8c1230", { weight: 800 });
  c.write("Wish", "ਵਿਸਾਖੀ ਦੀਆਂ ਲੱਖ ਲੱਖ ਵਧਾਈਆਂ", "Tiro Gurmukhi", 58, [540, 430, 1000], "#7a2c10");
  c.write("English", "HAPPY BAISAKHI", "Archivo Black", 56, [540, 1276, 900], "#fff3d6", {
    spacing: 6,
  });
  return c.ops;
}

// a red and white new year for bengal
export function boishakh() {
  const c = card(1080, 1080, "#fff8ec");
  c.draw("Red half", box(0, 0, 1080, 480), "#c4161c");
  c.draw(
    "Alpona",
    [
      ...wheel(28, leaf(96, 54, 0.7), { x: 540, y: 480, r: 360 }),
      ...wheel(28, oval(0, 0, 7), { x: 540, y: 480, r: 340 }),
    ],
    "#fff8ec",
  );
  c.draw(
    "Alpona below",
    [...wheel(14, leaf(96, 54, 0.7), { x: 540, y: 480, r: 360, from: 96.4, over: 180 })],
    "#c4161c",
  );
  c.draw("Sun", oval(540, 480, 320), "#ffc22e");
  c.write("Title", "শুভ\nনববর্ষ", "Galada", 190, [540, 450, 800], "#8c0f14", { lineHeight: 1.04 });
  c.write("Wish", "নতুন বছরের প্রীতি ও শুভেচ্ছা", "Tiro Bangla", 50, [540, 1012, 900], "#8c0f14");
  return c.ops;
}
