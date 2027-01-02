import { gulal, handprint, pichkari, splash } from "@arture/assets/festive";
import { dice, oval, round, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { type Area, HINDI, specks } from "./parts";

const [PINK, SUN, SKY, LEAF, ORANGE, INK] = [
  "#ec1e79",
  "#ffc400",
  "#14a5dd",
  "#5bb53a",
  "#ff6a13",
  "#35105a",
];
const over = { blend: "multiply" };

// colour thrown from every side at a white page
export function splashes() {
  const c = card(1080, 1080, "#fffdf8");
  c.group("Splashes", () => {
    c.draw("Pink", splash(170, 190, 250, 3), PINK, over);
    c.draw("Yellow", splash(880, 150, 250, 8), SUN, over);
    c.draw("Blue", splash(1000, 930, 200, 12), SKY, over);
    c.draw("Green", splash(110, 950, 190, 5), LEAF, over);
    c.draw("Orange", splash(540, 60, 150, 21), ORANGE, over);
    c.draw("Small pink", splash(560, 1040, 90, 33), PINK, over);
    c.draw("Small yellow", splash(60, 560, 110, 41), SUN, over);
  });
  c.write("Title", "HAPPY\nHOLI", "Archivo Black", 262, [540, 500, 1040], INK, {
    lineHeight: 0.9,
    spacing: -8,
  });
  c.write("Hindi", "रंगों का त्योहार मुबारक हो", HINDI, 58, [540, 822, 900], INK);
  return c.ops;
}

const HOLI_HAI: Area[] = [[150, 60, 800, 740]];

// bowls of colour on a flat ground
export function bowls() {
  const c = card(1080, 1350, "#ffcf33");
  c.draw("Sun", oval(540, 620, 430), "#ffdf70");
  c.draw("Dust", specks([40, 40, 1000, 780], 160, 7, 3, HOLI_HAI), PINK, { opacity: 0.8 });
  c.draw("Blue dust", specks([40, 40, 1000, 780], 90, 6, 11, HOLI_HAI), SKY);
  c.write("Title", "होली\nहै!", "Modak", 400, [540, 440, 1000], "#d3135f", {
    lineHeight: 0.86,
    shadow: { x: 10, y: 10, blur: 0, color: "#ffffff" },
  });
  c.art("Blue bowl", gulal(SKY), { x: -60, y: 820, size: 0.72 });
  c.art("Green bowl", gulal(LEAF), { x: 560, y: 820, size: 0.72 });
  c.art("Pink bowl", gulal(PINK), { x: 216, y: 850, size: 0.81 });
  c.draw("Table", "M0 1290H1080V1350H0Z", "#d3135f");
  return c.ops;
}

// only hands, each in its own colour
export function hands() {
  const c = card(1080, 1350, "#fdf6ec");
  const spots: [number, number, number, string, number][] = [
    [40, 60, -14, PINK, 0.5],
    [430, 20, 6, SUN, 0.52],
    [790, 60, 18, SKY, 0.46],
    [560, 470, -8, ORANGE, 0.56],
    [90, 470, 12, LEAF, 0.54],
  ];
  for (const [x, y, turn, color, size] of spots)
    c.art("Hand", handprint(color), { x, y, turn, size });
  c.write("Title", "Holi", "Instrument Serif", 300, [540, 1130, 900], INK, { italic: true });
  c.write("Wish", "Leave your colour on someone today", "Geist", 36, [540, 1232, 900], INK);
  return c.ops;
}

// a water gun and one long arc of colour
export function spray() {
  const c = card(1080, 1920, "#2b0f54");
  const d = dice(4);
  const arc = (k: number, w: number) =>
    round(
      [
        [250, 1440 - k],
        [420, 1040 - k],
        [760, 560 - k * 1.3],
        [1200, 240 - k * 1.5],
        [1200, 240 - k * 1.5 + w],
        [800, 620 - k + w],
        [480, 1100 - k + w * 0.5],
        [286, 1470 - k * 0.6],
      ],
      7,
    );
  c.group("Arcs of colour", () => {
    for (const [i, color] of [PINK, "#ee5a06", SUN, LEAF, SKY].entries())
      c.draw("Arc", arc(360 - i * 96, 150), color);
  });
  c.draw(
    "Drops",
    times(70, () => oval(d.from(380, 1080), d.from(160, 1300), d.from(3, 15))).flat(),
    "#ffffff",
    { opacity: 0.85 },
  );
  c.art("Water gun", pichkari(SUN).slice(1), { x: -50, y: 1690, size: 0.62, turn: -58 });
  c.write("Title", "रंग\nबरसे", "Modak", 330, [40, 360, 1000], "#ffffff", {
    align: "left",
    lineHeight: 0.84,
  });
  c.write(
    "Wish",
    "Happy Holi\nto you and yours",
    "Bricolage Grotesque",
    52,
    [1020, 1740, 620],
    "#ffffff",
    { align: "right", lineHeight: 1.1 },
  );
  return c.ops;
}
