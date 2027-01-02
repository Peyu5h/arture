import { crescent } from "@arture/assets/festive";
import { box, dice, hole, oval, poly, put, times } from "@arture/assets/pen";
import { card } from "../festive/card";

const DEVA = "Tiro Devanagari Hindi";
const SERIF = "Cormorant Garamond";

// a jeweller's page: one piece, a lot of dark, one offer
export function dhanteras() {
  const c = card(1080, 1350, { colors: ["#0f4a3a", "#041a15"], radial: true });
  c.surface("grain", 0.5);
  c.write("Hindi", "धनतेरस", "Rozha One", 330, [540, 420, 1060], "#1b6a54", { lineHeight: 1 });
  c.cut("Earrings", "earrings", [540, 640], 560, {
    shadow: { x: 24, y: 40, blur: 60, color: "#000a07cc" },
  });
  c.write("Title", "Dhanteras, 27 October", SERIF, 72, [540, 1152, 980], "#f5e3b8");
  c.write(
    "Offer",
    "No making charges on gold till 9 PM",
    "Outfit",
    32,
    [540, 1212, 900],
    "#d9b56a",
  );
  c.draw("Rule", box(500, 1242, 80, 2), "#d9b56a");
  c.write("Shop", "Ratnam Jewellers, Zaveri Bazaar", "Outfit", 27, [540, 1290, 900], "#f5e3b8");
  return c.ops;
}

// the moon seen through a sieve
export function karwa() {
  const c = card(1080, 1350, { colors: ["#7a0f22", "#2a0410"], angle: 180 });
  c.surface("grain", 0.45);
  c.draw("Moonlight", oval(540, 560, 520), { colors: ["#ffdca0aa", "#ffdca000"], radial: true });
  c.cut("Moon", "moon", [540, 560], 620, { adjust: { brightness: 1.4 } });
  const r = 352;
  const mesh = times(33, (i) => {
    const at = -r + (i + 1) * (r / 17);
    const half = Math.sqrt(r * r - at * at);
    return [
      ...box(540 + at - 1.5, 560 - half, 3, half * 2),
      ...box(540 - half, 560 + at - 1.5, half * 2, 3),
    ];
  }).flat();
  c.draw("Sieve", mesh, "#4a0614b3");
  c.draw(
    "Rim",
    [...oval(540, 560, 404), ...hole(oval(540, 560, 350))],
    { colors: ["#f3cf7c", "#a06a1e", "#f6dc98", "#8a5414"], angle: 135 },
    {
      shadow: { x: 0, y: 18, blur: 40, color: "#1a0208b3" },
    },
  );
  c.draw(
    "Beads on the rim",
    times(60, (i) =>
      oval(540 + 377 * Math.cos((i * Math.PI) / 30), 560 + 377 * Math.sin((i * Math.PI) / 30), 8),
    ).flat(),
    "#7a0f22",
  );
  c.write("Title", "करवा चौथ", "Yatra One", 168, [540, 1156, 1000], "#ffe2a6");
  c.write("Wish", "चाँद निकल आया है", DEVA, 54, [540, 1244, 900], "#f6c9a8");
  return c.ops;
}

// one long lamp from the top of the page and the evening behind it
export function lamp() {
  const c = card(1080, 1920, { colors: ["#0d2c4f", "#8a4a78", "#c55a3c"], angle: 180 });
  c.surface("grain", 0.55);
  c.draw("New moon", put(crescent(0, 0, 90, 0.22), { x: 220, y: 300, turn: -24 }), "#fff1cf");
  c.draw("Light", oval(690, 900, 560), { colors: ["#ffc95ab3", "#ffc95a00"], radial: true });
  c.cut("Lantern", "brass-lamp", [690, 760], 620);
  c.write("Title", "Eid\nMubarak", "Abril Fatface", 210, [64, 1500, 960], "#fff6e2", {
    align: "left",
    lineHeight: 0.92,
  });
  c.write(
    "Wish",
    "May your door stay open and your table full.",
    SERIF,
    48,
    [70, 1776, 900],
    "#fff6e2",
    { align: "left" },
  );
  c.write("Urdu", "عید مبارک", "Noto Nastaliq Urdu", 58, [66, 520, 300], "#fff1cf", {
    align: "left",
    lineHeight: 2.2,
  });
  return c.ops;
}

// white space, one feather
export function plume() {
  const c = card(1080, 1080, "#eef1ec");
  c.surface("paper", 0.5);
  c.cut("Feather", "feather", [590, 688], 1010, {
    shadow: { x: 18, y: 40, blur: 30, color: "#1d3b3a40" },
  });
  c.write("Title", "Happy\nJanmashtami", "Instrument Serif", 118, [60, 150, 800], "#123c3a", {
    align: "left",
    lineHeight: 0.96,
  });
  c.write("Hindi", "श्री कृष्ण जन्माष्टमी", DEVA, 40, [64, 330, 420], "#123c3a", { align: "left" });
  return c.ops;
}

// a studio portrait
export function studio() {
  const c = card(1080, 1080, { colors: ["#f3b7a2", "#d8785c"], angle: 180 });
  c.draw("Floor", box(0, 800, 1080, 280), { colors: ["#c9634a", "#e59a80"], angle: 180 });
  c.surface("grain", 0.45);
  c.cut("Ganesha", "ganesh-red", [720, 620], 1010, {
    shadow: { x: -30, y: 20, blur: 60, color: "#5a1a0e80" },
  });
  c.write("Title", "वक्रतुंड\nमहाकाय", "Tiro Devanagari Hindi", 96, [56, 180, 560], "#4a130b", {
    align: "left",
    lineHeight: 1.16,
  });
  c.write("Wish", "Ganesh Chaturthi\n4 September", "Outfit", 32, [62, 372, 400], "#4a130b", {
    align: "left",
    lineHeight: 1.35,
  });
  return c.ops;
}

// a joke between brothers and sisters, told with a plate
export function katli() {
  const c = card(1080, 1080, "#f7c9d4");
  c.draw("Table", "M0 560C260 500 820 620 1080 540V1080H0Z", "#1f4f46");
  c.cut("Kaju katli", "kaju-katli", [778, 706], 760, {
    rotation: 6,
    shadow: { x: 0, y: 26, blur: 40, color: "#07231db3" },
  });
  c.write("Title", "Happy\nBhai Dooj", "Bricolage Grotesque", 150, [54, 190, 980], "#b4123f", {
    ...{ align: "left", lineHeight: 0.94 },
    weight: 800,
    spacing: -5,
  });
  c.write(
    "Joke",
    "Dear bhai,\nhalf of these\nwere mine.",
    "Caveat",
    76,
    [60, 760, 420],
    "#ffe7b3",
    { align: "left", lineHeight: 0.98 },
  );
  c.write("From", "Your favourite sister", "Outfit", 29, [62, 1010, 420], "#ffe7b3", {
    align: "left",
  });
  return c.ops;
}

// marigolds on a string, silk the colour of aubergine
export function toran() {
  const c = card(1080, 1350, { colors: ["#5b1346", "#2b0724"], angle: 180 });
  c.surface("paper", 0.8);
  const r = dice(4);
  const drop = { x: 6, y: 14, blur: 18, color: "#14020fb3" };
  const mango = (x: number, y: number, turn: number) =>
    c.draw(
      "Mango leaf",
      put(poly([0, 0], [26, 70], [22, 150], [0, 210], [-22, 150], [-26, 70]), { x, y, turn }),
      { colors: ["#2f7d32", "#a5c74a"], angle: 160 },
      { shadow: drop },
    );
  times(11, (i) => mango(10 + i * 106, 60 + Math.sin((i * Math.PI) / 5) * 24, r.from(-7, 7)));
  times(14, (i) =>
    c.cut("Marigold", "marigold", [i * 84 - 4, 40 + Math.sin((i * Math.PI) / 6.5) * 26], 128, {
      rotation: i * 67,
      shadow: drop,
    }),
  );
  for (const [x, n] of [
    [36, 9],
    [1044, 9],
    [140, 5],
    [940, 5],
  ] as const)
    times(n, (i) =>
      c.cut("Marigold", "marigold", [x + r.from(-4, 4), 160 + i * 82], 104, {
        rotation: i * 83,
        shadow: drop,
      }),
    );
  c.write("Title", "गुढी\nपाडवा", "Amita", 210, [540, 660, 700], "#ffc94d", { lineHeight: 1.16 });
  c.write("Wish", "नूतन वर्षाच्या हार्दिक शुभेच्छा", DEVA, 52, [540, 1040, 900], "#ffeccb");
  c.write("From", "कुलकर्णी परिवार, पुणे", DEVA, 38, [540, 1250, 900], "#f0a6c4");
  return c.ops;
}
