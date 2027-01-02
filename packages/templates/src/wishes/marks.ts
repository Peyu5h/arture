import { flame, leaf, matki, type Paint, wheel } from "@arture/assets/festive";
import {
  bow,
  box,
  dice,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  round,
  stroke,
  times,
} from "@arture/assets/pen";
import { card } from "../festive/card";

const HINDI = "Tiro Devanagari Hindi";

// a red tilak and the rice that stays on it
export function tilak() {
  const c = card(1080, 1350, "#c27a45");
  c.surface("paper", 0.5, "soft-light");
  const mark = round(
    [
      [540, 130],
      [596, 330],
      [640, 560],
      [612, 730],
      [540, 780],
      [468, 730],
      [440, 560],
      [484, 330],
    ],
    5.2,
  );
  c.draw("Soft edge", mark, "#8c0f12", { blur: 14, opacity: 0.55 });
  c.draw("Tilak", mark, "#c3121a");
  c.surface("grain", 0.5, "multiply");
  const any = dice(31);
  const grain = round(
    [
      [0, -27],
      [7, -12],
      [7, 12],
      [0, 27],
      [-7, 12],
      [-7, -12],
    ],
    5,
  );
  const rice = times(17, () => {
    const t = any.next();
    return {
      x: 540 + any.from(-58, 58) * (0.5 + t * 0.7),
      y: 420 + t * 320,
      turn: any.from(-70, 70),
    };
  });
  c.draw(
    "Rice shadows",
    rice.flatMap((at) => put(grain, { ...at, x: at.x + 4, y: at.y + 7 })),
    "#5c0508",
    { blur: 4, opacity: 0.7 },
  );
  c.draw(
    "Rice",
    rice.flatMap((at) => put(grain, at)),
    "#fff6e4",
  );
  c.write("Title", "भाई दूज", "Tillana", 250, [540, 1070, 1060], "#fff6e4", { lineHeight: 1 });
  c.write("Wish", "तिलक तेरे माथे का, साथ हमेशा का", HINDI, 50, [540, 1186, 960], "#fff6e4");
  c.write("From", "तुम्हारी बहन, अनन्या", HINDI, 38, [540, 1262, 900], "#5f1d0c");
  return c.ops;
}

// Lakshmi has walked in: her prints go up the floor to the lamp-lit door
export function footprints() {
  const c = card(1080, 1350, "#f3e4cb");
  c.surface("paper", 0.35, "multiply");
  const foot = [
    ...round(
      [
        [-6, 92],
        [20, 84],
        [26, 50],
        [22, 18],
        [34, -18],
        [30, -50],
        [4, -62],
        [-24, -52],
        [-30, -20],
        [-22, 16],
        [-28, 54],
        [-26, 82],
      ],
      5,
    ),
    ...oval(-20, -80, 13, 16),
    ...oval(4, -88, 9, 12),
    ...oval(22, -82, 8, 10),
    ...oval(36, -70, 7, 9),
    ...oval(46, -55, 6, 8),
  ];
  const steps = times(7, (i) => {
    const t = i / 6;
    const size = 1.05 - t * 0.62;
    return {
      i,
      x: 540 + (i % 2 ? 78 : -78) * size + Math.sin(t * 3) * 30,
      y: 1200 - t * 690 - (1 - size) * 60,
      size,
    };
  });
  c.draw("Light from the door", "M410 430H670L1010 1350H70Z", {
    colors: ["#ffcf6bcc", "#ffcf6b00"],
    angle: 180,
  });
  c.art("Door", [
    ["#a5121f", poly([360, 440], [360, 150], [720, 150], [720, 440])],
    [
      "#ffe9b3",
      poly([404, 440], [404, 230], [440, 196], [540, 172], [640, 196], [676, 230], [676, 440]),
    ],
    ["#f2a51c", times(15, (i) => oval(372 + i * 24, 150, 14)).flat()],
    [
      "#2f7d32",
      times(8, (i) => put(leaf(46, 20, 0.7), { x: 384 + i * 45, y: 160, turn: 180 })).flat(),
    ],
    ["#a5121f", [...oval(470, 436, 22, 9), ...oval(610, 436, 22, 9)]],
    [
      "#ff8a1a",
      [...put(flame(34, 15), { x: 470, y: 430 }), ...put(flame(34, 15), { x: 610, y: 430 })],
    ],
  ]);
  c.draw(
    "Footprints",
    steps.flatMap(({ i, x, y, size }) =>
      put(foot, { x, y, size, turn: i % 2 ? 7 : -7, flip: false }),
    ),
    "#c5131f",
  );
  c.write("Title", "शुभ\nधनतेरस", "Yatra One", 150, [64, 830, 420], "#7d0c18", {
    align: "left",
    lineHeight: 1.02,
  });
  c.write("Wish", "आपके घर माँ लक्ष्मी\nका वास हो", HINDI, 44, [1016, 1180, 420], "#7d0c18", {
    align: "right",
    lineHeight: 1.4,
  });
  return c.ops;
}

// the line every Hindi word hangs from is his arrow, and the bow is drawn
export function arrowLine() {
  const c = card(1080, 1350, "#ffb000");
  c.surface("paper", 0.3, "multiply");
  const [ink, y] = ["#8f1210", 560];
  c.draw(
    "String",
    [
      ...stroke(
        [
          [650, 130],
          [96, y],
        ],
        2.5,
      ),
      ...stroke(
        [
          [96, y],
          [650, 2 * y - 130],
        ],
        2.5,
      ),
    ],
    "#fff6df",
  );
  const limb: Pt[] = [
    [650, 130],
    [700, 190],
    [806, 330],
    [850, 470],
    [856, y],
    [850, 2 * y - 470],
    [806, 2 * y - 330],
    [700, 2 * y - 190],
    [650, 2 * y - 130],
  ];
  c.draw(
    "Bow",
    stroke(limb, (t) => 8 + 32 * Math.sin(Math.PI * t) ** 0.7),
    "#fff6df",
  );
  c.write("Title", "राम नवमी", "Yatra One", 196, [480, y + 122, 1000], ink);
  c.draw(
    "Arrow",
    [
      ...box(70, y - 11, 880, 20),
      ...poly([930, y - 54], [1046, y - 1], [930, y + 52], [956, y - 1]),
      ...times(4, (i) =>
        poly(
          [70 + i * 26, y - 10],
          [40 + i * 26, y - 50],
          [58 + i * 26, y - 50],
          [88 + i * 26, y - 10],
        ),
      ).flat(),
      ...times(4, (i) =>
        poly(
          [70 + i * 26, y + 8],
          [40 + i * 26, y + 48],
          [58 + i * 26, y + 48],
          [88 + i * 26, y + 8],
        ),
      ).flat(),
    ],
    ink,
  );
  c.write("Wish", "मर्यादा, सत्य और साहस का पर्व\nआप सबको मुबारक", HINDI, 50, [540, 1150, 960], ink, {
    lineHeight: 1.4,
  });
  c.write("From", "श्री हनुमान मंदिर समिति", HINDI, 38, [540, 1284, 900], ink);
  return c.ops;
}

// the pot is broken and the curd says it
export function curd() {
  const c = card(1080, 1350, "#1d4ed0");
  c.draw(
    "Rope",
    stroke(
      [
        [540, -20],
        [540, 120],
      ],
      12,
    ),
    "#f6c445",
  );
  c.draw(
    "Curd",
    [
      ...round(
        [
          [440, 250],
          [640, 250],
          [664, 420],
          [760, 520],
          [900, 560],
          [900, 700],
          [180, 700],
          [180, 560],
          [330, 520],
          [420, 420],
        ],
        6,
      ),
    ],
    "#ffffff",
  );
  c.art("Pot", matki(), { x: 262, y: 40, size: 0.7 });
  c.write("Title", "गोविंदा\nआला रे!", "Modak", 330, [540, 770, 1080], "#ffffff", {
    ...{ lineHeight: 0.92, shadow: { x: 0, y: 12, blur: 0, color: "#0e2f8a" } },
  });
  const drops: [number, number, number][] = [
    [176, 1080, 90],
    [330, 1090, 150],
    [520, 1086, 60],
    [690, 1080, 130],
    [900, 1080, 70],
  ];
  c.draw(
    "Drips",
    drops.flatMap(([x, y, long]) =>
      round(
        [
          [x - 16, y - 40],
          [x + 16, y - 40],
          [x + 11, y + long * 0.5],
          [x + 19, y + long],
          [x, y + long + 20],
          [x - 19, y + long],
          [x - 11, y + long * 0.5],
        ],
        6,
      ),
    ),
    "#ffffff",
  );
  c.write("Wish", "दहीहंडीच्या हार्दिक शुभेच्छा", "Baloo 2", 56, [540, 1310, 1000], "#ffd84a");
  return c.ops;
}

// red cotton woven into white, thread by thread
const BIHU = `
.......xxxxxxxxx...........................
....xxxxxxxxxxxxxxx........................
...xxxxxxxxxxxxxxxx........................
...xxxxxxxxxxxxxxxx........................
..xxxxx...........x........................
..xxxxx....................................
..xxxx.....................................
xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
..xxxxx...........xxxxx...xxxxxx..xxxxx....
..xxxx..........xxxxxx....xxxxxxx.xxxxxx...
..xxxx......xxxxxxxxxx...xxxxxxxxxxxxxxxx..
..xxxx....xxxxxxxxxxxx...xxxxx.xxxxxxxxxx..
..xxxx...xxxxxxxxxxxxx...xxxx..xxxx..xxxx..
..xxxx...xxxxxx...xxxx...xxxx...xxx..xxxx..
..xxxx...xxxx.....xxxx...xxxxxx......xxxx..
..xxxx...xxxx.....xxxx...xxxxxx......xxxx..
..xxxx...xxxxxx...xxxx.....xxxx.....xxxxx..
..xxxx...xxxxxxxxxxxxx.............xxxxxx..
..xxxx.....xxxxxxxxxxx....xxxxxxxxxxxxxxx..
..xxxx.......xxxxxxxxx....xxxxxxxxxxxxxx...
..xxxx..........xxxxxx....xxxxxxxxxxxxx....
..xxxx............xxxx.....xxxxxxxxxxxx....
..............................xxxxxxxxxxxx.
.................................xxxxxxxxx.
.....................................xxxxx.
.........................................x.`;
const MOTIF = [
  "....x....",
  "...xxx...",
  "..xx.xx..",
  ".xx.x.xx.",
  "xx.xxx.xx",
  ".xx.x.xx.",
  "..xx.xx..",
  "...xxx...",
  "....x....",
];
export function gamosa() {
  const c = card(1080, 1350, "#fbf7ef");
  const s = 20;
  const weave = (rows: string[], x: number, y: number, n = s) =>
    rows.flatMap((row, j) =>
      [...row].flatMap((cell, i) =>
        cell === "x"
          ? [
              ...box(x + i * n + 1, y + j * n + 1, n - 2, n * 0.4),
              ...box(x + i * n + 1, y + j * n + n * 0.5, n - 2, n * 0.4),
            ]
          : [],
      ),
    );
  c.draw(
    "Cloth threads",
    [
      ...times(135, (i) => box(0, i * 10, 1080, 1.5)).flat(),
      ...times(108, (i) => box(i * 10, 0, 1.5, 1350)).flat(),
    ],
    "#e9dfcb",
  );
  const red = "#c8102a";
  for (const y of [0, 1290]) c.draw("Red border", box(0, y, 1080, 60), red);
  for (const y of [86, 1246]) c.draw("Red line", box(0, y, 1080, 16), red);
  c.draw("Woven flowers", times(9, (i) => weave(MOTIF, 12 + i * 120, 130, 11)).flat(), red);
  c.draw("Woven flowers below", times(9, (i) => weave(MOTIF, 12 + i * 120, 1118, 11)).flat(), red);
  c.draw("Bihu, woven", weave(BIHU.trim().split("\n"), 110, 320), red);
  c.write("Wish", "ৰঙালী বিহুৰ শুভেচ্ছা", "Atma", 84, [540, 1010, 960], red);
  return c.ops;
}

// real marigolds set in rings on a white courtyard
export function pookalam() {
  const c = card(1080, 1350, "#f4ecdc");
  c.surface("paper", 0.35, "multiply");
  c.draw("Gold border", [...box(0, 44, 1080, 26), ...box(0, 82, 1080, 6)], "#c8932e");
  const [cx, cy] = [540, 1010];
  c.draw("Shadow", oval(cx, cy + 12, 566), "#5a3410", { blur: 20, opacity: 0.45 });
  c.draw("Leaves", wheel(44, leaf(96, 46, 0.7), { x: cx, y: cy, r: 500 }), "#2c6b2f");
  c.draw("Ground of leaves", oval(cx, cy, 520), "#3d7f35");
  const rings = [
    ["marigold-yellow", 478, 30, 128],
    ["marigold-orange", 384, 26, 122],
    ["marigold-white", 290, 22, 112],
    ["marigold-rose", 204, 16, 112],
    ["marigold-yellow", 120, 10, 108],
    ["marigold-orange", 48, 5, 104],
    ["marigold-white", 0, 1, 96],
  ] as const;
  for (const [file, r, n, wide] of rings)
    c.group("Ring of flowers", () => {
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n;
        const [x, y] = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
        if (y < 1420) c.cut("Marigold", file, [x, y], wide, { rotation: (i * 67) % 360 });
      }
    });
  c.write("Title", "ഓണാശംസകൾ", "Baloo Chettan 2", 150, [540, 290, 1040], "#1f5a2a");
  c.write("English", "Happy Onam", "Cormorant Garamond", 72, [540, 400, 900], "#a06a1a", {
    italic: true,
  });
  return c.ops;
}

// the six tastes of the new year in six bowls
export function tastes() {
  const c = card(1080, 1350, "#ffcb2b");
  const any = dice(17);
  const bits = (n: number, r: number, one: (i: number) => Ink) =>
    times(n, (i) => {
      const [a, d] = [any.from(0, 360), r * any.next() ** 0.6];
      return put(one(i), { x: d * Math.cos(a), y: d * Math.sin(a), turn: a });
    }).flat();
  const jaggery = poly([-26, -18], [20, -24], [30, 12], [-8, 26], [-32, 10]);
  const chilli = stroke(
    [
      [-44, 10],
      [0, -8],
      [46, 8],
    ],
    (t) => 15 * (1 - t) + 3,
  );
  const fill: [string, Paint][] = [
    [
      "తీపి",
      [
        ["#8a4513", oval(0, 0, 104)],
        ["#b5651d", bits(15, 76, () => jaggery)],
        ["#d98c3f", bits(9, 70, () => put(jaggery, { size: 0.5 }))],
      ],
    ],
    [
      "పులుపు",
      [
        ["#3d1a0e", oval(0, 0, 104)],
        ["#5c2a18", bits(14, 74, () => oval(0, 0, 26, 18))],
        ["#8c4a2c", bits(8, 66, () => oval(0, 0, 12, 7))],
      ],
    ],
    [
      "చేదు",
      [
        ["#7da23f", oval(0, 0, 104)],
        ["#fffbe8", bits(30, 84, () => wheel(5, leaf(20, 9, 0.5)))],
        ["#f4c430", bits(18, 80, () => oval(0, 0, 4))],
      ],
    ],
    [
      "కారం",
      [
        ["#7d0f12", oval(0, 0, 104)],
        ["#d81f1f", bits(13, 66, () => chilli)],
        ["#ff6a4a", bits(5, 60, () => put(chilli, { size: 0.6 }))],
      ],
    ],
    [
      "ఉప్పు",
      [
        ["#e9eef0", oval(0, 0, 104)],
        ["#ffffff", bits(60, 88, () => box(-7, -7, 14, 14))],
        ["#c7d2d6", bits(26, 84, () => box(-4, -4, 8, 8))],
      ],
    ],
    [
      "వగరు",
      [
        ["#4d7a1f", oval(0, 0, 104)],
        ["#b7d65c", bits(17, 74, () => poly([-24, -16], [18, -22], [26, 14], [-14, 22]))],
        ["#f0f6c0", bits(12, 72, () => poly([-16, -10], [14, -12], [16, 10], [-10, 12]))],
      ],
    ],
  ];
  const at = fill.map((_, i): Pt => [210 + (i % 3) * 330, 760 + Math.floor(i / 3) * 330]);
  c.draw(
    "Shadows",
    at.flatMap(([x, y]) => oval(x + 12, y + 20, 138)),
    "#8a4a00",
    { blur: 14, opacity: 0.5, blend: "multiply" },
  );
  c.draw(
    "Steel bowls",
    at.flatMap(([x, y]) => oval(x, y, 138)),
    { colors: ["#ffffff", "#aeb8bd", "#f5f8f9", "#8f9a9f"], angle: 130 },
  );
  c.draw(
    "Inside of the bowls",
    at.flatMap(([x, y]) => oval(x, y, 122)),
    "#78858a",
  );
  for (const [i, [taste, paint]] of fill.entries()) {
    const [x, y] = at[i]!;
    c.art(taste, paint, { x, y });
    c.write(taste, taste, "Ramaraja", 46, [x, y + 192, 320], "#7a1c05");
  }
  c.write("Title", "ఉగాది", "Ramaraja", 330, [540, 330, 1060], "#1c5b2c");
  c.write("Wish", "ఆరు రుచుల కొత్త సంవత్సర శుభాకాంక్షలు", "Ramaraja", 50, [540, 510, 1020], "#7a1c05");
  return c.ops;
}

// night jasmine, the flower of the season, fallen on red
export function shiuli() {
  const c = card(1080, 1350, "#b00f1c");
  c.surface("paper", 0.45, "multiply");
  const any = dice(41);
  const petal = round(
    [
      [0, 0],
      [13, -18],
      [25, -44],
      [12, -62],
      [-4, -56],
      [-19, -48],
      [-13, -20],
    ],
    5,
  );
  const flowers = [
    ...times(26, () => ({
      x: any.from(-20, 1100),
      y: 1350 - any.next() ** 1.6 * 330,
      size: any.from(0.85, 1.35),
      turn: any.from(0, 360),
    })),
    ...[
      [130, 160, 1.2],
      [930, 250, 1],
      [880, 640, 1.25],
      [170, 760, 0.9],
      [1010, 900, 1.1],
      [60, 420, 0.8],
    ].map(([x, y, size]) => ({ x: x!, y: y!, size: size!, turn: any.from(0, 360) })),
  ].sort((a, b) => a.y - b.y);
  for (const at of flowers) {
    c.draw("Shadow", put(wheel(6, petal), { ...at, x: at.x + 8, y: at.y + 14 }), "#4a0208", {
      blur: 9,
      opacity: 0.55,
    });
    c.art(
      "Shiuli",
      [
        ["#f3e6d6", wheel(6, petal, { from: 9 })],
        ["#ffffff", wheel(6, put(petal, { size: 0.9 }))],
        ["#ff7a12", oval(0, 0, 11)],
        ["#ffb152", oval(-2, -3, 5)],
      ],
      at,
    );
  }
  c.write("Title", "শুভ\nশারদীয়া", "Atma", 270, [540, 440, 1060], "#fff8ec", { lineHeight: 1.02 });
  c.write("Wish", "মায়ের আগমনে ঘর ভরে উঠুক আনন্দে", "Atma", 52, [540, 830, 980], "#ffd9a0");
  c.write("From", "সেন পরিবার, কলকাতা", "Atma", 40, [540, 904, 900], "#ffd9a0");
  return c.ops;
}

// a day calendar, and the last page of the year half torn off
export function lastPage() {
  const c = card(1080, 1350, "#0f8f86");
  const page = "M170 210H910V1010H170Z";
  c.draw("Shadow", "M190 250H930V1050H190Z", "#03403c", { blur: 40, opacity: 0.6 });
  c.draw("New year page", page, "#fff3da");
  c.draw("New year header", "M170 210H910V340H170Z", "#ffb000");
  c.write("New month", "JANUARY", "Archivo Black", 62, [860, 300, 600], "#7a2c00", {
    align: "right",
  });
  c.write("New day", "1", "Anton", 520, [800, 880, 400], "#d8341c", { lineHeight: 1 });
  c.draw("Shadow of the page", "M170 210H800C760 420 690 640 430 1010H170Z", "#3a1a00", {
    blur: 24,
    opacity: 0.5,
  });
  c.draw("Old page", "M170 210H760C730 430 640 690 372 1010H170Z", "#ffffff");
  c.draw("Old header", "M170 210H760C754 254 746 298 735 340H170Z", "#d8341c");
  c.write("Old month", "DECEMBER", "Archivo Black", 62, [212, 300, 560], "#ffffff", {
    align: "left",
  });
  c.write("Old day", "31", "Anton", 470, [196, 850, 560], "#1b1b1d", {
    align: "left",
    lineHeight: 1,
  });
  c.draw(
    "Curl",
    "M760 210C730 430 640 690 372 1010C560 930 700 760 742 560C770 430 790 300 830 236C806 222 780 214 760 210Z",
    { colors: ["#ffffff", "#d9d2c6", "#fffaf0"], angle: 100 },
    { shadow: { x: 10, y: 14, blur: 22, color: "#3a1a0066" } },
  );
  c.draw("Binding", times(12, (i) => box(206 + i * 58, 176, 18, 60)).flat(), "#0a3532");
  c.write("Title", "Happy New Year", "Shrikhand", 118, [540, 1186, 1040], "#fff3da");
  c.write(
    "From",
    "See you on the other side, love from Kabir",
    "Outfit",
    36,
    [540, 1262, 960],
    "#bff0e6",
  );
  return c.ops;
}

// the page is one big kite, tissue, sticks and all
export function kitePage() {
  const c = card(1080, 1080, "#e91e63");
  const quarter = (name: string, d: string, colors: string[], angle: number) =>
    c.draw(name, d, { colors, angle });
  quarter("Pink tissue", "M0 0H1080L540 540Z", ["#f0246e", "#ff5b94"], 180);
  quarter("Yellow tissue", "M1080 0V1080L540 540Z", ["#ffc21a", "#ffe06a"], 90);
  quarter("Blue tissue", "M0 1080H1080L540 540Z", ["#1da7d8", "#0c7fc0"], 180);
  quarter("Green tissue", "M0 0V1080L540 540Z", ["#8fd03a", "#3fae49"], 90);
  c.surface("paper", 0.55, "multiply");
  c.draw(
    "Sticks",
    [
      ...stroke(
        [
          [-20, -20],
          [1100, 1100],
        ],
        11,
      ),
      ...stroke(
        bow([-60, 860], [860, -60], -0.34).map((b) => b.p),
        9,
      ),
    ],
    "#8a5a22",
    { shadow: { x: 3, y: 7, blur: 6, color: "#00000059" } },
  );
  c.draw(
    "Glued patches",
    [...put(box(-44, -44, 88, 88), { x: 540, y: 540, turn: 12 })],
    "#fff4d6",
    { shadow: { x: 0, y: 3, blur: 6, color: "#0000004d" } },
  );
  c.write("Title", "કાઇપો છે!", "Mogra", 236, [540, 640, 1080], "#ffffff", {
    ...{ lineHeight: 1, rotation: -8, stroke: { color: "#1a1038", width: 26 } },
  });
  c.write("Title face", "કાઇપો છે!", "Mogra", 236, [540, 640, 1080], "#ffffff", {
    lineHeight: 1,
    rotation: -8,
  });
  c.write("Wish", "ઉત્તરાયણની શુભકામનાઓ", "Mogra", 62, [540, 980, 1000], "#ffffff", {
    shadow: { x: 0, y: 3, blur: 0, color: "#0a4a78" },
  });
  return c.ops;
}
