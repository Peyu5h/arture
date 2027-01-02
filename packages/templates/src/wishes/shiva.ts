import {
  bowArrow,
  crescent,
  leaf,
  move,
  rays,
  toran,
  trishul,
  wheel,
} from "@arture/assets/festive";
import { oval, poly, put, soft, times, trim } from "@arture/assets/pen";
import { card } from "../festive/card";
import { HINDI, specks } from "./parts";

// the trident and the thin moon
export function shiva() {
  const c = card(1080, 1350, { colors: ["#0a1030", "#1d2f6f", "#5b6fb5"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 900], 90, 4, 51), "#dfe6ff");
  c.draw("Moon", put(crescent(400, 400, 360, 0.24), { x: 140, y: 110 }), "#f4f1e2");
  c.draw(
    "Far peaks",
    poly(
      [-40, 1400],
      [-40, 980],
      [150, 820],
      [280, 930],
      [540, 600],
      [790, 920],
      [930, 800],
      [1120, 980],
      [1120, 1400],
    ),
    "#31478f",
  );
  c.draw(
    "Snow",
    [
      ...poly(
        [540, 600],
        [404, 772],
        [462, 748],
        [502, 812],
        [548, 742],
        [604, 802],
        [630, 756],
        [674, 772],
      ),
      ...poly([150, 820], [88, 872], [140, 866], [168, 890], [196, 858]),
      ...poly([930, 800], [874, 850], [918, 846], [948, 880], [990, 857]),
    ],
    "#eef2ff",
  );
  // its foot stands behind the near peaks
  const trident = move(trishul(["#ffe3a3", "#a86a1c"]), { x: 376, y: 430, size: 0.55 });
  c.art(
    "Trident",
    trident.map(([fill, ink]) => [fill, trim(ink, 1080, 1080)]),
  );
  c.draw(
    "Near peaks",
    poly([-40, 1400], [-40, 1100], [220, 960], [480, 1080], [820, 930], [1120, 1090], [1120, 1400]),
    "#101b4a",
  );
  c.write("Title", "महाशिवरात्रि", "Rozha One", 160, [540, 1220, 1040], "#ffffff");
  c.write("Wish", "की हार्दिक शुभकामनाएँ", HINDI, 62, [540, 1304, 960], "#ffe3a3");
  return c.ops;
}

// one line on a grey page
export function shivaCalm() {
  const c = card(1080, 1080, "#e9e6df");
  c.draw("Three lines", times(3, (i) => soft(240, 300 + i * 92, 600, 46, 23)).flat(), "#8f8a80");
  c.draw("Red mark", put(leaf(150, 84, 0.7), { x: 540, y: 486 }), "#c4231f");
  c.write("Title", "ॐ नमः शिवाय", "Yatra One", 150, [540, 800, 1000], "#2b2a33");
  c.write(
    "Wish",
    "A quiet night, a clear mind",
    "Instrument Serif",
    56,
    [540, 900, 900],
    "#6b665c",
    { italic: true },
  );
  return c.ops;
}

// the bow against a noon sun
export function ramNavami() {
  const c = card(1080, 1350, "#ffb52e");
  c.draw("Beams", rays(32, 1300, 540, 600), "#ffc14a");
  c.draw("Sun", oval(540, 600, 340), "#ffe08a");
  c.draw("Sun flame", wheel(32, leaf(70, 46, 0.8), { x: 540, y: 600, r: 352 }), "#f0641e");
  c.art("Bow", bowArrow(["#8c1230", "#c0182b"]), { x: 190, y: 560, size: 0.72, turn: -45 });
  c.art("Garland", toran(1120, 3), { x: -20, y: -80 });
  c.write("Title", "राम नवमी", "Yatra One", 210, [540, 1150, 1040], "#8c1230");
  c.write("Wish", "की हार्दिक शुभकामनाएँ", HINDI, 64, [540, 1250, 960], "#8c1230");
  return c.ops;
}
