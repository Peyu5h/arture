import {
  bloom,
  bowArrow,
  feather,
  fire,
  flute,
  matki,
  move,
  rakhi,
  rays,
  rod,
} from "@arture/assets/festive";
import { bow, box, oval, poly, put, round, soft, stroke, times } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";
import { HINDI, specks } from "./parts";

const INK = "#3a0d0d";

// the arrow of light crossing ten heads in shadow
export function dussehraArrow() {
  const c = card(1080, 1350, { colors: ["#ffcf4a", "#ff8a1f", "#d8312a"], angle: 180 });
  c.draw("Sun", oval(540, 560, 360), "#ffe28a");
  const head = (x: number, y: number, s: number) =>
    put(
      round(
        [
          [0, -150],
          [-34, -96],
          [-88, -70],
          [-92, 20],
          [-60, 96],
          [0, 128],
          [60, 96],
          [92, 20],
          [88, -70],
          [34, -96],
        ],
        7,
      ),
      { x, y, size: s },
    );
  c.draw(
    "Ten heads",
    [
      ...head(540, 700, 1.25),
      ...[1, 2, 3, 4].flatMap((i) => [
        ...head(540 - 62 - i * 104, 716 + i * 8, 1 - i * 0.07),
        ...head(540 + 62 + i * 104, 716 + i * 8, 1 - i * 0.07),
      ]),
    ],
    INK,
  );
  c.draw(
    "Body",
    round(
      [
        [540, 800],
        [330, 850],
        [220, 960],
        [150, 1360],
        [930, 1360],
        [860, 960],
        [750, 850],
      ],
      8,
    ),
    INK,
  );
  c.art(
    "Fire",
    [
      [70, 300],
      [230, 380],
      [400, 300],
      [560, 420],
      [730, 320],
      [880, 390],
      [1020, 290],
    ].flatMap(([x, h]) => move(fire(h!), { x: x!, y: 1380 })),
  );
  c.art("Bow", bowArrow(["#7a2c10", "#fff3d6"]), { x: 250, y: 900, size: 0.62, turn: -58 });
  c.write("Title", "विजयादशमी", "Rozha One", 178, [540, 210, 1060], INK);
  c.write("Wish", "बुराई पर अच्छाई की जीत", HINDI, 58, [540, 300, 960], "#7a1a12");
  return c.ops;
}

// one arrow, one word
export function dussehraMark() {
  const c = card(1080, 1080, "#fdf3e1");
  c.draw("Ground", box(0, 700, 1080, 380), "#d8412f");
  c.art("Bow and arrow", bowArrow(["#7a2c10", "#f0a020"]), { x: 240, y: 60, size: 0.62 });
  c.write("Title", "Dussehra", "Abril Fatface", 190, [540, 906, 1040], "#fff3d6");
  c.write("Wish", "May the good in us win, every time", "Geist", 38, [540, 986, 900], "#ffe0bd");
  return c.ops;
}

// a thread tied across the whole page
export function rakhiThread() {
  const c = card(1080, 1080, "#ffd9dc");
  c.draw(
    "Dots",
    times(8, (i) => times(8, (j) => bloom(68 + i * 135, 68 + j * 135, 14, 5, 0.3)).flat()).flat(),
    "#ffc2c9",
  );
  c.art("Rakhi", rakhi(["#c8102e", "#ffb627", "#0c7c7c", "#fff6e4"]), {
    x: -60,
    y: 40,
    size: 0.86,
  });
  c.write("Title", "रक्षा बंधन", "Amita", 176, [540, 868, 1000], "#a80f2c");
  c.write("Wish", "For the one who always has my back", "Fraunces", 44, [540, 980, 940], "#7c2a3a");
  return c.ops;
}

// brother and sister, side by side
export function rakhiPair() {
  const c = card(1080, 1350, "#0d5c63");
  c.draw("Beams", rays(30, 1200, 540, 560), "#0f6a72");
  c.draw("Left edge", oval(310, 400, 262), "#ffc94a");
  c.draw("Right edge", oval(770, 400, 262), "#ffc94a");
  c.photo("woman", [68, 158, 484, 484], CUT.round, "#ffe2b0");
  c.photo("youth", [528, 158, 484, 484], CUT.round, "#f7a8b2");
  c.art("Rakhi", rakhi(["#e4344a", "#ffc94a", "#0d5c63", "#fff6e4"]), {
    x: 153,
    y: 462,
    size: 0.56,
  });
  c.write("Title", "Happy\nRaksha Bandhan", "DM Serif Display", 112, [540, 1010, 1000], "#fff6e4", {
    lineHeight: 1.02,
  });
  c.write("Hindi", "रक्षाबंधन की हार्दिक शुभकामनाएँ", HINDI, 52, [540, 1210, 960], "#ffc94a");
  return c.ops;
}

// the pot, out of reach for now
export function handi() {
  const c = card(1080, 1350, { colors: ["#2aa7d8", "#8ed7ee", "#ffe9b5"], angle: 180 });
  c.draw(
    "Rope",
    stroke(
      bow([-20, 130], [1100, 130], -0.06).map((b) => b.p),
      9,
    ),
    "#8a5a2b",
  );
  c.draw(
    "Paper flags",
    times(13, (i) =>
      poly(
        [24 + i * 84, 140 + Math.sin(((i + 0.5) / 13) * Math.PI) * 62],
        [92 + i * 84, 140 + Math.sin(((i + 0.5) / 13) * Math.PI) * 62],
        [58 + i * 84, 236 + Math.sin(((i + 0.5) / 13) * Math.PI) * 62],
      ),
    ).flat(),
    "#e4344a",
  );
  c.art("Pot", matki(), { x: 470, y: 190, size: 0.5 });
  // friends standing on shoulders
  const boy = (x: number, y: number, shirt: string, s = 1) =>
    c.art(
      "Friend",
      [
        [
          "#8a5430",
          [
            ...rod([-34, 40], [-66, -96], 26, true),
            ...rod([34, 40], [66, -96], 26, true),
            ...oval(0, -26, 38, 44),
          ],
        ],
        [
          "#22191a",
          round([
            [-40, -30],
            [-42, -62],
            [0, -84],
            [42, -62],
            [40, -30],
            [0, -50],
          ]),
        ],
        [shirt, soft(-50, 18, 100, 130, 30)],
        [
          "#fff3d6",
          [...rod([-24, 140], [-30, 222], 34, true), ...rod([24, 140], [30, 222], 34, true)],
        ],
      ],
      { x, y, size: s },
    );
  for (const [x, color] of [
    [250, "#e4344a"],
    [395, "#ffb627"],
    [540, "#0c7c7c"],
    [685, "#ffb627"],
    [830, "#e4344a"],
  ] as const)
    boy(x + 176, 1240, color);
  for (const [x, color] of [
    [322, "#0c7c7c"],
    [467, "#e4344a"],
    [612, "#ffb627"],
    [757, "#0c7c7c"],
  ] as const)
    boy(x + 176, 1076, color);
  boy(643, 912, "#ffb627");
  boy(788, 912, "#e4344a");
  c.write("Title", "गोविंदा\nआला रे!", "Modak", 150, [60, 460, 520], "#b3122b", {
    align: "left",
    lineHeight: 0.9,
  });
  c.write("Wish", "दहीहंडीच्या\nहार्दिक शुभेच्छा", HINDI, 48, [64, 700, 420], "#7a2c10", {
    align: "left",
    lineHeight: 1.25,
  });
  return c.ops;
}

// feather and flute on the night sky
export function krishna() {
  const c = card(1080, 1080, "#0b1f4b");
  c.draw("Moon", oval(820, 300, 210), "#ffe9b5");
  c.draw("Stars", specks([0, 0, 1080, 700], 70, 4, 13, [[50, 300, 640, 430]]), "#ffe9b5");
  c.art("Feather", feather(), { x: 680, y: 60, size: 0.56, turn: 20 });
  c.art("Flute", flute(), { x: 70, y: 860, size: 0.7, turn: -13 });
  c.write("Title", "Happy\nJanmashtami", "Instrument Serif", 102, [70, 420, 640], "#fff6e4", {
    align: "left",
    lineHeight: 0.96,
    italic: true,
  });
  c.write("Hindi", "जन्माष्टमी की\nशुभकामनाएँ", HINDI, 50, [70, 660, 560], "#ffc94a", {
    align: "left",
  });
  return c.ops;
}
