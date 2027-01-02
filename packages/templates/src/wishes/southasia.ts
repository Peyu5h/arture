import {
  crescent,
  fanous,
  leaf,
  rays,
  tiles,
  vesakLantern,
  waterLily,
  wheel,
} from "@arture/assets/festive";
import { box, oval, put, round, stroke, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { specks } from "./parts";

const [GREEN, RED, CREAM] = ["#006a4e", "#f42a41", "#fff6e0"];

// a red sun over green fields
export function bijoy() {
  const c = card(1080, 1350, GREEN);
  c.draw("Beams", rays(40, 1500, 540, 520), "#0a7558");
  c.draw("Sun", oval(540, 520, 320), RED);
  c.draw(
    "Birds",
    [
      [70, 210, 1],
      [210, 130, 0.7],
      [820, 150, 0.9],
    ].flatMap(([x, y, s]) =>
      round(
        [
          [x!, y!],
          [x! + 50 * s!, y! - 30 * s!],
          [x! + 90 * s!, y! + 10 * s!],
          [x! + 130 * s!, y! - 30 * s!],
          [x! + 180 * s!, y!],
          [x! + 120 * s!, y! - 6 * s!],
          [x! + 90 * s!, y! + 34 * s!],
          [x! + 54 * s!, y! - 4 * s!],
        ],
        5,
      ),
    ),
    CREAM,
  );
  c.draw(
    "Rice",
    times(27, (i) => {
      const x = i * 42 - 6,
        y = 860 + (i % 3) * 26;
      return [
        ...stroke(
          [
            [x, 1000],
            [x + 6, y + 60],
            [x + 20, y],
          ],
          (t) => 7 - 3 * t,
        ),
        ...times(6, (j) =>
          put(leaf(34, 15, 0.9), {
            x: x + 20 + (j % 2 ? 7 : -7),
            y: y + 14 + j * 14,
            turn: j % 2 ? 32 : -32,
          }),
        ).flat(),
      ];
    }).flat(),
    "#ffc93c",
  );
  c.draw("Ground", box(0, 985, 1080, 365), "#004b37");
  c.write("Title", "মহান বিজয় দিবস", "Galada", 150, [540, 1150, 1040], CREAM);
  c.write("Date", "১৬ ডিসেম্বর", "Tiro Bangla", 74, [540, 1268, 900], "#ffc93c");
  return c.ops;
}

// a lantern in an arch
export function eidBangla() {
  const c = card(1080, 1080, "#0c4a46");
  c.art("Pattern", tiles(1080, 1080, 180, "#115650"));
  c.draw("Moon", put(crescent(0, 0, 320, 0.2), { x: 560, y: 420, turn: -24 }), "#f2c14e");
  c.art("Lantern", fanous(), { x: 424, y: 80, size: 0.52 });
  c.write("Title", "ঈদ মোবারক", "Galada", 210, [540, 970, 1040], CREAM);
  return c.ops;
}

// paper lanterns for the full moon of may
export function vesak() {
  const c = card(1080, 1350, { colors: ["#10204f", "#2c3f8f"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 900], 70, 4, 71), "#ffe9b5");
  c.draw("Moon", oval(540, 430, 330), "#ffe9b5");
  c.art("Vesak lantern", vesakLantern(), { x: 200, y: 20, size: 0.68 });
  c.art("Small lantern", vesakLantern(["#f2719a", "#7b4fc4", "#fff3d6"]), {
    x: -30,
    y: 420,
    size: 0.3,
  });
  c.art("Lantern on the right", vesakLantern(["#7fcbe0", "#1f8a8a", "#fff3d6"]), {
    x: 810,
    y: 420,
    size: 0.3,
  });
  c.write("Title", "සුබ වෙසක්\nමංගල්‍යයක් වේවා", "Abhaya Libre", 138, [540, 1060, 1040], "#ffffff", {
    lineHeight: 1.12,
  });
  c.write("English", "Happy Vesak", "Instrument Serif", 56, [540, 1302, 900], "#ffe9b5", {
    italic: true,
  });
  return c.ops;
}

// white lilies for the new year in april
export function avurudu() {
  const c = card(1080, 1080, "#f5a51c");
  c.draw("Sun", oval(540, 430, 330), "#ffce54");
  c.draw("Sun flames", wheel(24, leaf(96, 44, 1), { x: 540, y: 430, r: 346 }), "#d9480f");
  c.art("Lily", waterLily(["#ffffff", "#1f7a4a", "#ffc93c"]), { x: 130, y: 190, size: 0.745 });
  c.draw("Base", box(0, 770, 1080, 310), "#8c1d18");
  c.write("Title", "සුබ අලුත් අවුරුද්දක් වේවා", "Abhaya Libre", 92, [540, 920, 1020], "#ffe9b5");
  c.write(
    "English",
    "HAPPY SINHALA AND TAMIL NEW YEAR",
    "Archivo Black",
    34,
    [540, 1006, 1000],
    "#ffffff",
    { spacing: 2 },
  );
  return c.ops;
}
