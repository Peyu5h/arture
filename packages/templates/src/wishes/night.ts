import { flame, frill, leaf, type Paint, wheel } from "@arture/assets/festive";
import { dice, type Ink, oval, put, stroke, times } from "@arture/assets/pen";
import { card } from "../festive/card";

// the year written in the air with a sparkler, the hand still holding it
export function sparkler() {
  const c = card(1080, 1350, "#050304");
  c.scene("Photo", "sparkler-hand", [0, 0, 1080, 1350], [0.55, 0.72, 1]);
  const any = dice(5);
  const light = (r: number, color: string) => ({ x: 0, y: 0, blur: r, color });
  c.write("Year", "2028", "Dancing Script", 410, [545, 520, 1060], "#fff6dc", {
    shadow: [light(14, "#ffd27a"), light(46, "#ff9a2e"), light(110, "#ff5a0a")],
  });
  const sparks = times(260, (): Ink => {
    const [x, y, turn, long] = [
      any.from(90, 1000),
      any.from(170, 580),
      any.from(0, 6.28),
      any.from(4, 26),
    ];
    return stroke(
      [
        [x, y],
        [x + Math.cos(turn) * long, y + Math.sin(turn) * long],
      ],
      (t) => 2.6 * (1 - t) + 0.5,
    );
  }).flat();
  c.draw("Sparks", sparks, "#ffd48a", { blend: "screen" });
  c.write("Wish", "Happy New Year", "Cormorant Garamond", 84, [90, 1196, 900], "#ffe9c4", {
    align: "left",
    italic: true,
  });
  c.write("From", "Rohan, Meera and little Tara", "Outfit", 32, [94, 1260, 800], "#e0a25c", {
    align: "left",
  });
  return c.ops;
}

// garba seen from the roof: ten skirts open round the lamp, sticks meeting sticks
const SILKS = [
  ["#d6105f", "#fff3d8", "#9c0846"],
  ["#0b8a78", "#fff3d8", "#065f52"],
  ["#5b1fa8", "#ff8fb8", "#3f1280"],
  ["#d9281e", "#ffe3a0", "#9c130f"],
  ["#14479c", "#ffb35c", "#0c2f6e"],
  ["#e0570f", "#fff3d8", "#a83a04"],
  ["#8a0f4a", "#7fe0d0", "#5f0731"],
];
function dancer([silk, trim, fold]: readonly string[]): Paint {
  const skin = "#c98450";
  const arm = (s: number) =>
    stroke(
      [
        [s * 26, -4],
        [s * 78, -22],
        [s * 104, -96],
      ],
      (t) => 19 - t * 7,
    );
  return [
    [trim!, frill(28, 150)],
    [silk!, oval(0, 0, 144)],
    [fold!, wheel(22, leaf(84, 13, 0.9, 0.7), { r: 52 })],
    [trim!, wheel(28, oval(0, 0, 5, 7), { r: 130 })],
    [fold!, oval(0, 0, 54)],
    [skin, [...arm(1), ...arm(-1)]],
    [trim!, [...oval(97, -70, 12, 6), ...oval(-97, -70, 12, 6)]],
    [
      "#fff3cf",
      [
        ...stroke(
          [
            [78, -88],
            [158, -142],
          ],
          11,
        ),
        ...stroke(
          [
            [-78, -88],
            [-158, -142],
          ],
          11,
        ),
      ],
    ],
    [silk!, oval(0, 6, 46, 27)],
    ["#170b10", [...oval(0, -4, 27, 29), ...oval(0, 25, 17)]],
    ["#fff6e0", wheel(9, oval(0, 0, 5), { y: 25, r: 18 })],
  ];
}
export function roof() {
  const c = card(1080, 1350, "#ffc629");
  const [cx, cy, far, n] = [540, 756, 350, 7];
  const ring = (count: number, r: number, size: number) =>
    wheel(count, oval(0, 0, size), { x: cx, y: cy, r });
  c.draw(
    "Chalk rings",
    [...ring(44, 186, 5), ...wheel(22, leaf(46, 20, 0.8), { x: cx, y: cy, r: 118 })],
    "#fffaf0",
  );
  const spots = times(n, (i) => {
    const turn = (i * 360) / n;
    const a = ((turn - 90) * Math.PI) / 180;
    return { x: cx + far * Math.cos(a), y: cy + far * Math.sin(a), turn, size: 0.93 };
  });
  c.draw(
    "Shadows",
    spots.flatMap((at) => put(oval(0, 0, 150), { ...at, x: at.x + 12, y: at.y + 24 })),
    "#a84e00",
    { blur: 12, opacity: 0.45, blend: "multiply" },
  );
  for (const [i, at] of spots.entries()) c.art("Dancer", dancer(SILKS[i]!), at);
  c.art(
    "Garbo",
    [
      ["#8f2a10", oval(0, 0, 72)],
      ["#d3552a", oval(0, 0, 62)],
      ["#fff0cf", wheel(14, oval(0, 0, 5), { r: 51 })],
      ["#4a1508", oval(0, 0, 36)],
      ["#ffb12e", flame(84, 36)],
      ["#fffbe6", flame(50, 19)],
    ],
    { x: cx, y: cy },
  );
  c.write("Title", "ગરબા", "Mogra", 262, [540, 214, 1060], "#8a0f4a", { lineHeight: 1 });
  c.write("Wish", "નવરાત્રીની હાર્દિક શુભકામનાઓ", "Mogra", 50, [540, 1310, 1000], "#8a0f4a");
  return c.ops;
}

// the idol going home: half in the water, and so is his name
export function visarjan() {
  const c = card(1080, 1350, { colors: ["#ec6a2a", "#d83a2c", "#7d1d3f"], angle: 180 });
  c.write("Title", "बाप्पा", "Gajraj One", 392, [540, 356, 1080], "#fff0cf", {
    ...{ lineHeight: 1, stroke: { color: "#fff0cf", width: 3 } },
  });
  c.cut("Ganesh", "ganesh-swing", [540, 812], 700);
  c.draw(
    "Water",
    "M0 1010C180 980 300 1030 470 1008S760 980 900 1010S1040 1020 1080 1002V1350H0Z",
    { colors: ["#1a5a7ae0", "#06202fff"], angle: 180 },
  );
  c.write("Call", "पुढच्या वर्षी लवकर या!", "Ranga", 112, [540, 1190, 1000], "#ffe9a8");
  c.write("From", "शिवाजी चौक मित्र मंडळ, पुणे", "Ranga", 50, [540, 1276, 900], "#9fd4e0");
  return c.ops;
}

// flag on a hill and a lot of sky
export function hill() {
  const c = card(1080, 1350, "#dfe9f2");
  c.scene("Photo", "flag-hill", [0, 0, 1080, 1350], [0.5, 0.5, 1]);
  c.write("Title", "जय\nहिन्द", "Khand", 290, [64, 330, 560], "#14275f", {
    align: "left",
    lineHeight: 0.92,
  });
  c.write("Day", "15 अगस्त\nस्वतंत्रता दिवस", "Khand", 50, [70, 700, 440], "#14275f", {
    align: "left",
    lineHeight: 1.15,
  });
  return c.ops;
}

export function temple() {
  const c = card(1080, 1350, "#0c0a05");
  c.scene("Photo", "radha-krishna", [0, 0, 1080, 1350], [0.5, 0.55, 1]);
  c.draw("Shade", "M0 700H1080V1350H0Z", { colors: ["#0c0a0500", "#0c0a05f5"], angle: 180 });
  c.write("Title", "जन्माष्टमी", "Jaini", 250, [540, 1206, 1060], "#ffdf8a", { lineHeight: 1 });
  c.write("Wish", "राधे राधे! कान्हा का जन्मदिन मुबारक", "Yatra One", 46, [540, 1288, 960], "#ffdf8a");
  return c.ops;
}
