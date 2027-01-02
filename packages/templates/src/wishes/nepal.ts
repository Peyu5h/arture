import {
  bloom,
  diya,
  garlandDog,
  kite,
  lampRow,
  marigolds,
  prayerFlags,
  rangoli,
  rays,
  snowMountain,
  tikaPlate,
  toran,
  YELLOW,
} from "@arture/assets/festive";
import { box, hole, oval, poly, put, soft, times } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";
import { HINDI, specks } from "./parts";

const [RED, GOLD, CREAM] = ["#c4161c", "#ffc93c", "#fff5df"];

// barley shoots, red rice and a blessing
export function dashain() {
  const c = card(1080, 1350, RED);
  c.draw("Beams", rays(32, 1400, 540, 620), "#cf2a24");
  c.art("Garland", toran(1120, 3), { x: -20, y: -70 });
  c.draw("Round", oval(540, 640, 380), GOLD);
  c.draw("Inner round", oval(540, 640, 350), CREAM);
  c.art("Plate", tikaPlate(), { x: 150, y: 430, size: 0.71 });
  c.write("Title", "शुभ विजया दशमी", "Rozha One", 142, [540, 1140, 1040], CREAM);
  c.write("Wish", "दसैंको हार्दिक मंगलमय शुभकामना", HINDI, 58, [540, 1240, 1000], GOLD);
  return c.ops;
}

// kites and a swing under the white mountains
export function dashainKites() {
  const c = card(1080, 1080, { colors: ["#4fb0e5", "#bfe6f5"], angle: 180 });
  c.art("Mountains", snowMountain(), { x: -160, y: 330, size: 1 });
  c.draw("Hills", "M0 850C200 760 380 800 540 850C720 770 900 760 1080 840V1080H0Z", "#2f8a4a");
  c.art("Kite", kite(["#d7261e", "#ffc93c", "#ffffff", "#14505c"], "cross"), {
    x: 690,
    y: 40,
    size: 0.42,
    turn: 16,
  });
  c.art("Small kite", kite(["#2a63c4", "#ffffff", "#ffc93c", "#d7261e"], "stripe"), {
    x: 120,
    y: 180,
    size: 0.26,
    turn: -14,
  });
  c.write("Title", "दसैं आयो!", "Baloo 2", 210, [540, 980, 1040], "#ffffff", { weight: 800 });
  return c.ops;
}

// lamps in a row on a new moon night
export function tihar() {
  const c = card(1080, 1920, { colors: ["#1b0d33", "#4a174f", "#a63a3c"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 700], 70, 4, 37, [[30, 120, 1020, 500]]), "#ffe9b5");
  c.art("Rangoli", rangoli.petals(["#f0641e", "#ffc93c", "#fff3d6", "#c4161c", "#5b1846"]), {
    x: 90,
    y: 720,
    size: 0.9,
  });
  c.art("Lamp", diya(["#c65a2a", "#8c3513", "#ffcf7a"]), { x: 290, y: 890, size: 0.5 });
  c.art("Row of lamps", lampRow(), { x: 60, y: 1650, size: 0.6 });
  c.write("Title", "शुभ तिहार", "Amita", 220, [540, 400, 1040], GOLD);
  c.write("Wish", "दीपावली तथा तिहारको शुभकामना", HINDI, 60, [540, 580, 1000], CREAM);
  return c.ops;
}

// the day of the dog
export function kukur() {
  const c = card(1080, 1080, "#ffb52e");
  c.draw(
    "Dots",
    times(8, (i) => times(8, (j) => bloom(68 + i * 135, 68 + j * 135, 22, 8, 0.24)).flat()).flat(),
    "#ffc14f",
  );
  c.art("Dog", garlandDog(), { x: 190, y: 250, size: 0.83 });
  c.write("Title", "कुकुर तिहार", "Baloo 2", 156, [540, 210, 1040], "#8c1230", { weight: 800 });
  return c.ops;
}

// flags over the pass, for the new year in april
export function newYear() {
  const c = card(1080, 1350, { colors: ["#f7b267", "#fde6c8"], angle: 180 });
  c.draw("Sun", oval(540, 680, 190), "#fff6e0");
  c.art("Mountains", snowMountain(["#7a3b52", "#fffaf2", "#c98a92"]), { x: -160, y: 440, size: 1 });
  c.draw("Ground", box(0, 1120, 1080, 230), "#4a1f38");
  c.draw("Slope", "M0 1130C260 1040 620 1060 1080 1130V1180H0Z", "#4a1f38");
  c.art("Prayer flags", prayerFlags(), { x: -40, y: 10, size: 0.74 });
  c.art("Second line of flags", prayerFlags(), { x: -160, y: 860, size: 0.86, turn: -4 });
  c.write("Title", "नयाँ वर्ष २०८४", "Yatra One", 150, [540, 440, 1040], "#6b1d3a");
  c.write("Wish", "हार्दिक मंगलमय शुभकामना", HINDI, 62, [540, 1270, 980], "#fde6c8");
  return c.ops;
}

// red and green for teej, with a photo
export function teej() {
  const c = card(1080, 1350, "#0f6b4a");
  c.draw("Border", [...box(0, 0, 1080, 1350), ...hole(soft(40, 40, 1000, 1270, 30))], RED);
  c.draw(
    "Border marks",
    [
      ...times(18, (i) => [
        ...put(poly([0, -14], [12, 0], [0, 14], [-12, 0]), { x: 30 + i * 60, y: 20 }),
        ...put(poly([0, -14], [12, 0], [0, 14], [-12, 0]), { x: 30 + i * 60, y: 1330 }),
      ]).flat(),
    ],
    GOLD,
  );
  c.draw("Photo edge", CUT.arch, GOLD, { x: 246, y: 116, w: 588, h: 768, viewBox: [100, 100] });
  c.photo("lady", [262, 134, 556, 750], CUT.arch, "#ffe2b0");
  c.art(
    "Flowers",
    marigolds(
      times(13, (i) => [240 + i * 50, 880]),
      36,
    ),
    {},
  );
  c.art(
    "Yellow flowers",
    marigolds(
      times(12, (i) => [265 + i * 50, 908]),
      28,
      YELLOW,
    ),
    {},
  );
  c.write("Title", "हरितालिका तीज", "Rozha One", 138, [540, 1100, 980], GOLD);
  c.write("Wish", "हार्दिक मंगलमय शुभकामना", HINDI, 62, [540, 1200, 900], CREAM);
  return c.ops;
}
