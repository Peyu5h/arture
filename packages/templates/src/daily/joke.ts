import { bloom, dove, wheel } from "@arture/assets/festive";
import {
  box,
  dice,
  hole,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  round,
  spin,
  stroke,
  times,
} from "@arture/assets/pen";
import { card } from "../festive/card";
import { bolt, glints, shout, starRow, sticker, wordArt } from "./kitsch";

const burst = (n: number, x: number, y: number, far = 1700): Ink =>
  times(n, (i) =>
    poly([x, y], spin((i * 360) / n, far, x, y), spin(((i + 0.5) * 360) / n, far, x, y)),
  ).flat();

// the local hero's birthday, paid for by everyone whose face is on it
export function bhai() {
  const c = card(1080, 1080, { colors: ["#ff00a8", "#ff7a00", "#ffe600"], angle: 180 });
  c.draw("Rays", burst(24, 540, 420), "#fff70066");
  c.draw("Lightning", [...bolt(150, 330, 1.5, 12), ...bolt(930, 330, 1.5, -12)], "#fffb9a", {
    shadow: { x: 0, y: 0, blur: 40, color: "#00e5ff" },
  });
  c.draw("Halo", oval(540, 470, 290), { colors: ["#ffffff", "#00e5ff00"], radial: true });
  c.cut("Bhai", "man", [540, 490], 470, { shadow: sticker("#ffffff", 9) });
  const pals = [
    ["cap", 130, 640, 210, -9],
    ["youth", 300, 690, 190, 7],
    ["sardar", 790, 690, 200, -6],
    ["scarf", 952, 636, 210, 10],
  ] as const;
  for (const [who, x, y, w, rotation] of pals)
    c.cut("Friend", who, [x, y], w, { rotation, shadow: sticker() });
  c.draw("Red strip", "M0 770L1080 730V960L0 990Z", { colors: ["#d4002a", "#7a0018"], angle: 90 });
  c.draw("Gold edges", "M0 760L1080 720V738L0 778ZM0 982L1080 952V968L0 998Z", {
    colors: ["#fff3a0", "#c98a00", "#fff3a0", "#c98a00"],
    angle: 0,
  });
  wordArt(
    c,
    ["Title", "भाई का बर्थडे है", "Baloo 2", 142, [540, 900, 1040], "#ffe600", { rotation: -2 }],
    { rim: "#d4002a", edge: "#ffffff", by: 10 },
  );
  wordArt(c, ["Top line", "जन्मदिन की ढेर सारी बधाई", "Baloo 2", 72, [540, 100, 1040], "#ffffff"], {
    rim: "#0033cc",
    edge: "#ffe600",
    side: "#001a66",
    by: 7,
  });
  shout(c, "KING\nSIZE", [150, 210, 96]);
  shout(c, "No. 1", [930, 210, 96], { fill: "#00e5ff", ink: "#7a00b8", turn: 12 });
  c.write(
    "Names",
    "शुभेच्छुक: पप्पू, गोलू, छोटू, मोनू, सोनू, बिट्टू और समस्त मित्र मंडली (उधार सहित)",
    "Baloo 2",
    30,
    [540, 1046, 1060],
    "#5a0018",
  );
  c.draw(
    "Glints",
    glints([
      [690, 262, 70],
      [392, 300, 44],
      [1010, 800, 50],
      [70, 850, 44],
    ]),
    "#ffffff",
  );
  return c.ops;
}

// arrives at 5.40 AM, in eleven groups
export function morning() {
  const c = card(1080, 1080, { colors: ["#ff9ad5", "#ffd1a8", "#b8f2ff", "#9dffb0"], angle: 160 });
  c.draw("Sunrise", burst(36, 540, 560), "#ffffff59");
  c.draw("Sun", oval(540, 560, 260), { colors: ["#fffbd0", "#ffd000", "#ff8a0000"], radial: true });
  c.cut("Rose, left", "rose", [96, 910], 430, { rotation: -24 });
  c.cut("Rose, right", "rose", [996, 910], 440, { rotation: 28 });
  c.cut("Small rose", "rose", [960, 150], 220, { rotation: 60 });
  c.cut("Chai", "chai-top", [540, 590], 330, {
    shadow: { x: 0, y: 0, blur: 50, color: "#ffffff" },
  });
  c.art("Dove", dove("#ffffff", "#cfe6ff"), { x: 30, y: 60, size: 0.26 });
  wordArt(c, ["Title", "सुप्रभात", "Baloo 2", 210, [540, 260, 900], "#ff0073", { rotation: -3 }], {
    rim: "#ffffff",
    edge: "#ffb700",
    side: "#7a0038",
    by: 9,
  });
  c.write(
    "Saying",
    "जो सोता है वो खोता है,\nजो जागता है\nवो फॉरवर्ड करता है",
    "Kalam",
    54,
    [540, 880, 700],
    "#7a0038",
    { lineHeight: 1.2, shadow: sticker("#ffffff", 4) },
  );
  c.write("English", "Have A Beautifull Day!!", "Dancing Script", 62, [540, 1030, 700], "#0038c7", {
    shadow: sticker("#ffffff", 4),
  });
  c.draw(
    "Glints",
    glints([
      [240, 420, 60],
      [840, 470, 76],
      [700, 330, 40],
      [400, 760, 44],
    ]),
    "#ffffff",
  );
  return c.ops;
}

// the secretary has had enough
export function notice() {
  const c = card(1080, 1350, "#fffbe0");
  c.draw("Border", "M0 0H1080V1350H0ZM44 44V1306H1036V44Z", "#ff0000", { fillRule: "evenodd" });
  const check = times(27, (i) =>
    [box(i * 40, i % 2 ? 0 : 22, 40, 22), box(i * 40, i % 2 ? 1328 : 1306, 40, 22)].flat(),
  ).flat();
  c.draw("Checks", check, "#ffe600");
  wordArt(c, ["Title", "सूचना!!!", "Baloo 2", 220, [540, 250, 980], "#ff0000"], {
    rim: "#ffe600",
    edge: "#0000c8",
    side: "#000000",
    by: 10,
  });
  c.write("Underline", "FINAL WARNING (7TH)", "Archivo Black", 62, [540, 360, 960], "#0000c8", {
    underline: true,
  });
  c.write(
    "Words",
    "जिसकी भी सफ़ेद गाड़ी है\n(सबकी सफ़ेद है)\nकृपया गेट के सामने से हटाएं।",
    "Baloo 2",
    64,
    [540, 480, 960],
    "#000000",
    { lineHeight: 1.24 },
  );
  c.draw("Yellow box", box(80, 730, 920, 250), "#ffe600", {
    stroke: { color: "#ff0000", width: 8 },
  });
  c.write("Threat", "हवा निकाल दी जाएगी।", "Yatra One", 88, [540, 826, 900], "#ff0000");
  c.write("Small threat", "टायर की। और शायद आपकी भी।", "Kalam", 54, [540, 926, 900], "#000000");
  c.write(
    "Also",
    "*यही नियम चप्पल, साइकिल और शर्मा जी पर भी लागू",
    "Baloo 2",
    36,
    [540, 1050, 960],
    "#0000c8",
  );
  c.write(
    "Sign",
    "आदेशानुसार,\nसचिव (निर्विरोध, क्योंकि कोई और बनना नहीं चाहता)",
    "Kalam",
    36,
    [1010, 1136, 760],
    "#000000",
    { align: "right", lineHeight: 1.3 },
  );
  const stamp: Ink = [
    ...oval(0, 0, 104),
    ...hole(oval(0, 0, 97)),
    ...oval(0, 0, 84),
    ...hole(oval(0, 0, 80)),
  ];
  c.draw("Stamp", put(stamp, { x: 200, y: 1190 }), "#5b2bd4b3");
  c.write("Stamp words", "SEEN BY\nNOBODY", "Archivo Black", 28, [200, 1186, 170], "#5b2bd4b3", {
    rotation: -14,
    lineHeight: 1.05,
  });
  return c.ops;
}

// one topper, used nine times
export function tuition() {
  const c = card(1080, 1350, { colors: ["#001a8c", "#0066ff", "#00c8ff"], angle: 180 });
  c.draw("Rays", burst(30, 540, 300), "#ffffff1f");
  wordArt(c, ["Title", "EKDUM PASS", "Archivo Black", 128, [540, 176, 1060], "#ffe600"], {
    rim: "#ff0000",
    edge: "#ffffff",
    side: "#000033",
    by: 10,
  });
  wordArt(c, ["Classes", "CLASSES", "Archivo Black", 96, [540, 282, 1000], "#ffffff"], {
    rim: "#ff00a8",
    edge: "#ffe600",
    side: "#000033",
    by: 8,
  });
  c.write("Claim", "पिछले साल का रिज़ल्ट: 100% बच्चे आए थे", "Baloo 2", 44, [540, 356, 1000], "#ffffff");
  const marks = ["99.9%", "99.9%", "99.8%", "33%", "99.9%", "बाल-बाल"];
  const who = ["friend", "youth", "scarf", "cap", "friend", "elder"] as const;
  who.forEach((one, i) => {
    const [x, y] = [200 + (i % 3) * 340, 540 + Math.floor(i / 3) * 360];
    c.draw("Ring of petals", bloom(x, y, 140, 18, 0.08), i % 2 ? "#ff00a8" : "#ffe600");
    c.photo(
      one,
      [x - 112, y - 112, 224, 224],
      "M50 0A50 50 0 1 1 50 100A50 50 0 1 1 50 0Z",
      "#ffffff",
    );
    c.draw(
      "Ribbon",
      put(poly([-150, -30], [150, -30], [128, 0], [150, 30], [-150, 30], [-128, 0]), {
        x,
        y: y + 138,
      }),
      "#ff0000",
    );
    c.write("Marks", marks[i]!, "Baloo 2", 46, [x, y + 154, 250], "#ffffff");
  });
  c.draw("Strip", box(0, 1086, 1080, 264), { colors: ["#ffe600", "#ff8a00"], angle: 90 });
  c.write(
    "Subjects",
    "Maths | Science | English | गिल्ली-डंडा | Handwriting",
    "Archivo Black",
    32,
    [540, 1142, 1040],
    "#c4001a",
  );
  c.write("Offer", "3 महीने की फीस में 3 महीने पढ़ाई!", "Baloo 2", 62, [540, 1222, 1040], "#001a8c");
  c.write(
    "Where",
    "ऊपर वाली मंज़िल, समोसे की दुकान के ठीक ऊपर (ख़ुशबू फ्री)",
    "Baloo 2",
    36,
    [540, 1302, 1040],
    "#000000",
  );
  shout(c, "ADMISSION\nOPEN", [936, 420, 96], { size: 30 });
  return c.ops;
}

// if everything shouts, something must be on sale
export function loot() {
  const c = card(1080, 1080, "#ffe600");
  c.draw("Rays", burst(28, 540, 560), "#ff0000");
  c.draw("Middle", bloom(540, 560, 400, 20, 0.07), "#ffffff");
  c.draw("Inner ring", bloom(540, 560, 372, 20, 0.07), "#0000c8");
  wordArt(
    c,
    ["Title", "LOOT LO!", "Archivo Black", 190, [540, 220, 1080], "#ffffff", { rotation: -4 }],
    { rim: "#ff0000", edge: "#000000", side: "#7a0000", by: 14 },
  );
  c.write("Figure", "90%", "Anton", 330, [540, 690, 760], "#ffe600", { lineHeight: 1 });
  c.write("Off", "OFF*", "Anton", 120, [540, 820, 500], "#ffffff", { lineHeight: 1 });
  shout(c, "1 के साथ\n1 हैंगर\nफ्री", [158, 480, 142], { size: 46 });
  shout(c, "आज ही\nआखिरी दिन\n(रोज़)", [922, 480, 142], {
    fill: "#00e5ff",
    ink: "#c4001a",
    turn: 10,
    size: 44,
  });
  shout(c, "WOW", [180, 820, 92], { fill: "#39ff14", ink: "#0000c8", turn: -16 });
  shout(c, "NEW?", [900, 820, 92], { fill: "#ff00a8", ink: "#ffffff", turn: 14 });
  c.draw("Strip", box(0, 950, 1080, 130), "#000000");
  c.write(
    "Shop",
    "बाबूलाल साड़ी, सूट, शर्टिंग, मोबाइल कवर एवं आइसक्रीम",
    "Baloo 2",
    42,
    [540, 1008, 1040],
    "#ffe600",
  );
  c.write(
    "Terms",
    "*90% उन चीज़ों पर जो अब नहीं हैं। फैशन के दौर में गारंटी की इच्छा न करें।",
    "Baloo 2",
    27,
    [540, 1054, 1040],
    "#ffffff",
  );
  return c.ops;
}

// a certificate nobody applied for
export function award() {
  const c = card(1080, 1080, "#fff7d6");
  const r = dice(5);
  c.draw(
    "Wavy lines",
    times(34, (i) =>
      stroke(
        times(28, (k): Pt => [k * 40, i * 33 + Math.sin(k * 0.9 + i) * 13]),
        2,
      ),
    ).flat(),
    "#ffb70055",
  );
  for (const [m, w, color] of [
    [30, 20, "#c98a00"],
    [56, 6, "#c4001a"],
    [74, 12, "#0a7a3c"],
  ] as const)
    c.draw("Frame", `M${m} ${m}H${1080 - m}V${1080 - m}H${m}Z`, null, {
      stroke: { color, width: w },
    });
  c.draw(
    "Corner flowers",
    [
      [74, 74],
      [1006, 74],
      [74, 1006],
      [1006, 1006],
    ].flatMap(([x, y]) => bloom(x!, y!, 62, 10, 0.2)),
    "#ff0073",
  );
  c.write("Top", "अखिल मोहल्ला चाय महासभा", "Rozha One", 58, [540, 172, 840], "#0a7a3c");
  wordArt(c, ["Title", "राष्ट्रीय चाय रत्न", "Baloo 2", 108, [540, 300, 860], "#ffcf00"], {
    rim: "#c4001a",
    edge: "#ffffff",
    side: "#5a0010",
    by: 8,
  });
  c.cut("Chai", "kulhad", [262, 552], 220, { shadow: sticker("#ffcf00", 8) });
  const cup: Ink = [
    ...round(
      [
        [-90, -130],
        [90, -130],
        [76, 10],
        [20, 60],
        [-20, 60],
        [-76, 10],
      ],
      8,
    ),
    ...box(-14, 50, 28, 70),
    ...box(-70, 116, 140, 40),
  ];
  const ear = [...oval(0, 0, 52, 58), ...hole(oval(0, 0, 32, 38))];
  c.draw(
    "Cup handles",
    put([...put(ear, { x: -98, y: -70 }), ...put(ear, { x: 98, y: -70 })], {
      x: 832,
      y: 610,
      size: 1.2,
    }),
    "#c98a00",
  );
  c.draw("Cup", put(cup, { x: 832, y: 566, size: 1.1 }), {
    colors: ["#8a5a00", "#ffe680", "#c98a00", "#fff3b0", "#8a5a00"],
    angle: 90,
  });
  c.write("Cup words", "No.1", "Shrikhand", 58, [832, 520, 200], "#c4001a");
  c.write(
    "Given to",
    "यह सम्मान\nचाचा जी\nको दिया जाता है",
    "Kalam",
    54,
    [540, 510, 420],
    "#3a1a00",
    { lineHeight: 1.25 },
  );
  c.write(
    "For",
    "दिन में ग्यारह कप पीकर भी यह कहने के लिए कि\n“मैं चाय ज़्यादा नहीं पीता”",
    "Baloo 2",
    40,
    [540, 812, 820],
    "#3a1a00",
    { lineHeight: 1.3 },
  );
  c.write("Sign left", "अध्यक्ष\n(स्वयं चाचा जी)", "Kalam", 30, [260, 940, 300], "#3a1a00", {
    lineHeight: 1.2,
  });
  c.write("Sign right", "दूध वाला\n(गवाह)", "Kalam", 30, [820, 940, 300], "#3a1a00", {
    lineHeight: 1.2,
  });
  const medal = frillOf(540, 936, 54);
  c.draw("Medal", medal, "#ff0073");
  c.draw("Medal middle", oval(540, 936, 40), "#ffcf00");
  c.draw(
    "Glints",
    glints([
      [936, 440, 54],
      [r.from(330, 360), 470, 40],
      [620, 900, 30],
    ]),
    "#ffffff",
  );
  return c.ops;
}
const frillOf = (x: number, y: number, r: number) => [
  ...oval(x, y, r),
  ...wheel(16, oval(0, 0, r * 0.22), { x, y, r }),
];

// a hoarding across the road for the fourth attempt
export function licence() {
  const c = card(1600, 900, { colors: ["#00b341", "#c8ff00", "#ffe600"], angle: 90 });
  c.draw("Rays", burst(30, 1240, 420, 2200), "#ffffff4d");
  c.draw("Road", poly([0, 760], [1600, 690], [1600, 900], [0, 900]), "#2a2a2a");
  c.draw(
    "Road marks",
    times(9, (i) =>
      poly(
        [i * 190, 834 - i * 7],
        [i * 190 + 110, 830 - i * 7],
        [i * 190 + 104, 846 - i * 7],
        [i * 190 - 6, 850 - i * 7],
      ),
    ).flat(),
    "#ffffff",
  );
  c.draw("Halo", oval(1250, 420, 330), { colors: ["#ffffff", "#ffffff00"], radial: true });
  c.cut("The driver", "youth", [1250, 440], 500, { shadow: sticker("#ffffff", 10) });
  for (const [who, x, rotation] of [
    ["elder", 900, -8],
    ["lady", 1490, 9],
  ] as const)
    c.cut("Relative", who, [x, 600], 250, { rotation, shadow: sticker() });
  wordArt(
    c,
    ["Title", "हार्दिक बधाई", "Baloo 2", 168, [470, 236, 1060], "#ff0000", { rotation: -3 }],
    { rim: "#ffffff", edge: "#0000c8", side: "#00004a", by: 12 },
  );
  c.write("Name", "चि. मोनू", "Rozha One", 124, [430, 404, 800], "#0000c8", {
    shadow: sticker("#ffffff", 5),
  });
  c.write(
    "Why",
    "को चौथी बार में ड्राइविंग लाइसेंस\nमिलने पर समस्त मोहल्ले की ओर से\nशुभकामनाएँ एवं हेलमेट",
    "Baloo 2",
    54,
    [450, 516, 860],
    "#3a0008",
    { lineHeight: 1.2 },
  );
  c.write(
    "Thanks",
    "विशेष आभार: वह खंभा, जो अब भी खड़ा है",
    "Baloo 2",
    46,
    [620, 866, 1100],
    "#ffe600",
  );
  shout(c, "L", [960, 150, 90], { fill: "#ffffff", ink: "#ff0000", size: 110, turn: -8 });
  c.draw(
    "Glints",
    glints([
      [1440, 180, 80],
      [1060, 250, 56],
      [820, 120, 46],
    ]),
    "#ffffff",
  );
  return c.ops;
}

// a party that will definitely start tomorrow
export function party() {
  const c = card(1080, 1350, { colors: ["#7a1fe0", "#ff00a8", "#ffb700"], angle: 180 });
  c.draw("Rays", burst(26, 700, 620), "#ffffff26");
  c.draw("Halo", oval(700, 620, 380), { colors: ["#ffffffcc", "#ffffff00"], radial: true });
  c.cut("The leader", "leader", [730, 690], 600, { shadow: sticker("#ffffff", 10) });
  wordArt(c, ["Title", "कल से पार्टी", "Baloo 2", 178, [540, 220, 1060], "#ffe600"], {
    rim: "#7a00b8",
    edge: "#ffffff",
    side: "#2a0050",
    by: 12,
  });
  c.write("Small line", "(आज थोड़ा काम है)", "Kalam", 62, [540, 318, 900], "#ffffff");
  const pillow = round(
    [
      [-120, -60],
      [0, -46],
      [120, -60],
      [108, 0],
      [120, 60],
      [0, 48],
      [-120, 60],
      [-108, 0],
    ],
    7,
  );
  c.draw("Pillow", put(pillow, { x: 200, y: 570, turn: -8, size: 1.15 }), "#ffffff", {
    stroke: { color: "#2a0050", width: 5 },
  });
  c.draw(
    "Dent",
    put(
      stroke(
        [
          [-60, 4],
          [-10, -14],
          [50, 6],
        ],
        6,
      ),
      { x: 200, y: 570, turn: -8 },
    ),
    "#b9a3d6",
  );
  c.write("Snore", "zzZ", "Shrikhand", 74, [270, 486, 200], "#ffe600", { rotation: -12 });
  c.write("Symbol", "चुनाव चिह्न:\nतकिया", "Baloo 2", 42, [200, 730, 340], "#ffffff", {
    lineHeight: 1.15,
  });
  c.draw("Strip", "M0 960L1080 920V1350H0Z", "#ffe600");
  c.draw("Strip edge", "M0 944L1080 904V924L0 964Z", "#7a00b8");
  wordArt(
    c,
    ["Promise", "इस बार पक्का!", "Baloo 2", 130, [540, 1074, 1040], "#ff0000", { rotation: -2 }],
    { rim: "#ffffff", edge: "#7a00b8", side: "#2a0050", by: 8 },
  );
  c.write(
    "Promises",
    "• जिम सोमवार से    • पढ़ाई कल सुबह से    • डाइट शादी के बाद",
    "Baloo 2",
    37,
    [540, 1160, 1060],
    "#2a0050",
  );
  c.draw("Stars", starRow(9, 140, 1200, 100, 17), "#7a00b8");
  c.write("Leader name", "नेता जी “देखता हूँ” प्रसाद", "Rozha One", 62, [540, 1278, 1040], "#c4001a");
  c.write("Foot", "निवेदक: पाँच मिनट और, पाँच मिनट और", "Baloo 2", 32, [540, 1326, 1040], "#2a0050");
  return c.ops;
}
