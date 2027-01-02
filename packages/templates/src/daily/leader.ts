import { beads, leaf, wheel } from "@arture/assets/festive";
import { box, type Ink, oval, type Pt, poly, put, round, stroke, times } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";
import { deep } from "../festive/type";

// posters for a public figure of any party or none: every face is a stand-in, the symbol is an
// empty ring, and two colours run through each so the whole page can change with them
type Card = ReturnType<typeof card>;
type Who = Parameters<Card["photo"]>[0];

const symbol = (c: Card, x: number, y: number, size: number) =>
  c.cut("Your symbol", "your-symbol", [x, y], size, {
    shadow: { x: 0, y: 6, blur: 16, color: "#00000040" },
  });

// small round pictures in a line, all the same size
function faces(
  c: Card,
  who: Who[],
  [x, y, r, gap]: [number, number, number, number],
  rim: string,
  ground: string,
) {
  c.group("Supporters", () =>
    who.forEach((one, i) => {
      c.draw("Rim", oval(x + i * gap, y, r + 7), rim);
      c.photo(one, [x + i * gap - r, y - r, r * 2, r * 2], CUT.round, ground);
    }),
  );
}
const stand = { x: 0, y: 0, blur: 44, color: "#00000059" };
const sweep = (y: number, rise: number, thick: number, w = 1080): Ink =>
  round(
    [
      [-80, y + rise],
      [w * 0.3, y + rise * 0.2],
      [w * 0.72, y + rise * 0.7],
      [w + 80, y - rise],
      [w + 80, y - rise + thick],
      [w * 0.72, y + rise * 0.7 + thick * 1.1],
      [w * 0.3, y + rise * 0.2 + thick * 1.1],
      [-80, y + rise + thick],
    ],
    7,
  );

// greetings for any festival: change one line and it is the next one
export function festival() {
  const c = card(1080, 1080, { colors: ["#fff6e3", "#ffe2b0"], angle: 180 });
  c.draw("Lamps of light", wheel(40, leaf(900, 26, 0.9), { x: 760, y: 560, r: 120 }), "#ffffff8c");
  c.draw("Back sweep", sweep(770, 60, 420), { colors: ["#7a1d5c", "#4c0d38"], angle: 90 });
  c.cut("The leader", "leader", [790, 590], 560, { shadow: stand });
  c.draw("Gold sweep", sweep(846, 52, 26), "#f2a71b");
  c.draw("Front sweep", sweep(872, 52, 330), { colors: ["#8f236c", "#5b1044"], angle: 90 });
  c.write("Wish", "आप सभी को", "Baloo 2", 46, [60, 268, 480], "#5b1044", { align: "left" });
  deep(
    c,
    [
      "Festival",
      "दीपावली",
      "Baloo 2",
      170,
      [56, 430, 620],
      "#8f236c",
      { align: "left", lineHeight: 1 },
    ],
    { side: "#f2a71b", by: 7, steps: 4 },
  );
  c.write("Wish again", "की हार्दिक\nशुभकामनाएँ", "Baloo 2", 84, [60, 524, 560], "#5b1044", {
    align: "left",
    lineHeight: 1.06,
  });
  faces(c, ["cap", "lady", "sardar", "youth", "scarf"], [98, 108, 52, 128], "#f2a71b", "#8f236c");
  symbol(c, 984, 116, 148);
  c.write("Name", "आपका नाम", "Baloo 2", 84, [60, 980, 640], "#ffffff", { align: "left" });
  c.write("Post", "पद और क्षेत्र", "Baloo 2", 42, [62, 1036, 640], "#ffe2b0", { align: "left" });
  return c.ops;
}

// the leader's birthday: a page of light with the cake left out on purpose
export function birthday() {
  const c = card(1080, 1350, { colors: ["#0c5f6b", "#06303c"], angle: 180 });
  c.surface("grain", 0.4);
  c.draw("Ring of leaves", wheel(36, leaf(150, 62, 0.5), { x: 540, y: 560, r: 372 }), "#f5b83d");
  c.draw("Ring", oval(540, 560, 394), "#fff4d9");
  c.draw("Beads", beads(64, 380, 7, { x: 540, y: 560 }), "#0c5f6b");
  c.photo("leader", [180, 200, 720, 720], CUT.round, {
    colors: ["#1b8c98", "#0c5f6b"],
    angle: 180,
  });
  c.draw(
    "Ribbon tails",
    "M60 940L220 900V1030L60 1070L110 1004ZM1020 940L860 900V1030L1020 1070L970 1004Z",
    "#c27f10",
  );
  c.draw("Ribbon", "M150 880C380 940 700 940 930 880V1020C700 1080 380 1080 150 1020Z", "#f5b83d", {
    shadow: { x: 0, y: 12, blur: 24, color: "#00000066" },
  });
  c.write("Title", "वाढदिवसाच्या शुभेच्छा", "Baloo 2", 82, [540, 1000, 780], "#06303c");
  c.write("Name", "आपले नाव", "Yatra One", 138, [540, 1186, 980], "#fff4d9");
  c.write("Post", "पद, मतदारसंघ", "Baloo 2", 46, [540, 1250, 900], "#f5b83d");
  c.write("From", "शुभेच्छुक: तुमचे नाव आणि मित्र परिवार", "Baloo 2", 36, [540, 1312, 980], "#fff4d9");
  symbol(c, 940, 130, 150);
  return c.ops;
}

// across the road on the day of the visit
export function welcome() {
  const c = card(1600, 900, { colors: ["#fffaf0", "#fbe3c8"], angle: 90 });
  c.draw("Slant", "M0 0H760L560 900H0Z", { colors: ["#a3182f", "#6e0c1e"], angle: 160 });
  c.draw("Gold slant", "M760 0H792L592 900H560Z", "#e9a820");
  c.cut("The guest", "leader", [1240, 520], 700, { shadow: stand });
  c.draw("Foot", "M0 770H1600V900H0Z", { colors: ["#6e0c1e", "#a3182f"], angle: 90 });
  c.draw("Foot line", box(0, 758, 1600, 12), "#e9a820");
  c.write("Hello", "सादर अभिनंदन एवं", "Baloo 2", 62, [64, 190, 600], "#ffdfa0", { align: "left" });
  c.write("Title", "स्वागत", "Yatra One", 250, [56, 410, 640], "#ffffff", {
    align: "left",
    lineHeight: 1,
  });
  c.write("Who", "मुख्य अतिथि का नाम", "Baloo 2", 58, [64, 520, 540], "#ffffff", { align: "left" });
  c.write("Their post", "पद, ज़िला", "Baloo 2", 40, [64, 576, 500], "#ffdfa0", { align: "left" });
  faces(c, ["youth", "lady", "cap", "elder"], [110, 678, 48, 118], "#e9a820", "#a3182f");
  c.write(
    "From",
    "निवेदक: आपका नाम, वार्ड 12 एवं समस्त साथी",
    "Baloo 2",
    52,
    [800, 854, 1500],
    "#ffffff",
  );
  symbol(c, 1496, 116, 160);
  return c.ops;
}

// for a new post or a seat won
export function congratulations() {
  const c = card(1080, 1080, { colors: ["#21409a", "#101f57"], angle: 150 });
  c.surface("grain", 0.35);
  c.draw(
    "Slats",
    times(9, (i) =>
      poly([i * 150 - 200, 1080], [i * 150 + 340, 0], [i * 150 + 400, 0], [i * 150 - 140, 1080]),
    ).flat(),
    "#ffffff12",
  );
  c.draw(
    "Garland leaves",
    times(25, (i) => {
      const a = Math.PI * (0.08 + (0.84 * i) / 24);
      return put(leaf(70, 30), {
        x: 330 - Math.cos(a) * 292,
        y: 470 + Math.sin(a) * 420,
        turn: (a * 180) / Math.PI - 90 + (i % 2 ? 30 : 150),
      });
    }).flat(),
    "#ffce3a",
  );
  c.cut("The leader", "lady", [330, 560], 560, { shadow: stand });
  c.draw("Foot", "M0 850L1080 800V1080H0Z", "#ffce3a");
  c.write("Title", "অভিনন্দন", "Galada", 150, [1030, 330, 640], "#ffce3a", { align: "right" });
  c.write(
    "Why",
    "নবনির্বাচিত সভাপতিকে\nআন্তরিক শুভেচ্ছা",
    "Tiro Bangla",
    50,
    [1030, 430, 560],
    "#ffffff",
    { align: "right", lineHeight: 1.35 },
  );
  c.write("Name", "আপনার নাম", "Galada", 108, [60, 970, 660], "#101f57", { align: "left" });
  c.write("Post", "পদ এবং এলাকা", "Tiro Bangla", 42, [64, 1036, 600], "#101f57", { align: "left" });
  faces(c, ["scarf", "elder", "woman"], [752, 956, 52, 122], "#101f57", "#21409a");
  symbol(c, 980, 120, 150);
  return c.ops;
}

// said after the count
export function thanks() {
  const c = card(1080, 1350, "#f4f1ea");
  c.surface("paper", 0.5);
  c.draw("Panel", "M0 0H1080V720C760 860 320 860 0 720Z", {
    colors: ["#e0572b", "#a8320f"],
    angle: 180,
  });
  c.write("Title", "Thank\nyou", "Archivo Black", 300, [540, 330, 1100], "#ffffff26", {
    lineHeight: 0.9,
    spacing: -12,
  });
  c.cut("The leader", "woman", [540, 560], 620, { shadow: stand });
  c.draw("Edge", "M0 720C320 860 760 860 1080 720V900H0Z", "#f4f1ea");
  c.draw("Edge line", "M0 720C320 860 760 860 1080 720V734C760 874 320 874 0 734Z", "#1d4e4a");
  c.write(
    "Main words",
    "Thank you, every one of you",
    "Archivo Black",
    58,
    [540, 940, 1000],
    "#a8320f",
    { spacing: -2 },
  );
  c.write(
    "Words",
    "You stood in the sun to vote. Our door stays open,\nwhoever you voted for.",
    "Outfit",
    38,
    [540, 1010, 960],
    "#1d4e4a",
    { lineHeight: 1.4 },
  );
  c.write("Name", "Your name", "Archivo Black", 78, [64, 1210, 700], "#1d4e4a", {
    align: "left",
    spacing: -3,
  });
  c.write("Post", "Your post, your area", "Outfit", 36, [66, 1266, 700], "#1d4e4a", {
    align: "left",
  });
  symbol(c, 938, 1210, 190);
  return c.ops;
}

// the meeting in the big ground
export function rally() {
  const c = card(1080, 1350, { colors: ["#ffcf3d", "#f59a12"], angle: 180 });
  c.surface("grain", 0.5);
  const crowd = (y: number, n: number, r: number, off: number): Ink =>
    times(n, (i) => {
      const x = (i + off) * (1080 / (n - 1));
      return [
        ...oval(x, y, r),
        ...round(
          [
            [x - r * 1.5, y + r * 4],
            [x - r * 1.3, y + r * 1.5],
            [x, y + r * 1.05],
            [x + r * 1.3, y + r * 1.5],
            [x + r * 1.5, y + r * 4],
          ],
          8,
        ),
      ];
    }).flat();
  c.draw(
    "Flag poles",
    times(6, (i) =>
      poly(
        [90 + i * 180, 560 + (i % 2) * 40],
        [98 + i * 180, 560 + (i % 2) * 40],
        [110 + i * 180, 900],
        [102 + i * 180, 900],
      ),
    ).flat(),
    "#35103d",
  );
  c.draw(
    "Flags",
    times(6, (i) =>
      round(
        [
          [94 + i * 180, 562 + (i % 2) * 40],
          [150 + i * 180, 548 + (i % 2) * 40],
          [226 + i * 180, 572 + (i % 2) * 40],
          [220 + i * 180, 640 + (i % 2) * 40],
          [150 + i * 180, 620 + (i % 2) * 40],
          [98 + i * 180, 636 + (i % 2) * 40],
        ],
        9,
      ),
    ).flat(),
    "#8a2b8f",
  );
  c.draw("Back of the crowd", crowd(800, 15, 30, 0), "#6d2175");
  c.draw("Middle of the crowd", crowd(856, 12, 40, 0.3), "#541a5c");
  c.draw("Front of the crowd", [...crowd(930, 9, 54, 0), ...box(0, 1000, 1080, 350)], "#35103d");
  c.write("Small line", "விடுதலைத் திடலில்", "Baloo Thambi 2", 54, [56, 130, 800], "#35103d", {
    align: "left",
  });
  deep(
    c,
    [
      "Title",
      "மாபெரும்\nபொதுக்கூட்டம்",
      "Baloo Thambi 2",
      146,
      [52, 290, 1000],
      "#8a2b8f",
      { align: "left", lineHeight: 1.02 },
    ],
    { side: "#fff1c2", by: 6, steps: 3 },
  );
  c.write("When", "ஞாயிறு, மாலை 5 மணி", "Baloo Thambi 2", 58, [56, 1110, 760], "#ffcf3d", {
    align: "left",
  });
  c.write("Where", "நாள், இடம், ஊர்", "Baloo Thambi 2", 44, [58, 1180, 760], "#ffffff", {
    align: "left",
  });
  c.write("Name", "உங்கள் பெயர் அழைக்கிறார்", "Baloo Thambi 2", 44, [58, 1276, 760], "#ffffff", {
    align: "left",
  });
  symbol(c, 920, 1170, 230);
  return c.ops;
}

// said quietly: one picture, one lamp, no colour
export function condolence() {
  const c = card(1080, 1350, "#f1efeb");
  c.surface("paper", 0.7);
  c.draw("Frame", "M60 60H1020V1290H60Z", null, { stroke: { color: "#2b2b2e", width: 3 } });
  c.photo("elder", [270, 220, 540, 620], CUT.door, "#c9c6c0", { adjust: { gray: 1 } });
  const white = "#ffffff";
  const thread = (i: number): Pt => [304 + i * 23.6, 420 + Math.sin((i / 20) * Math.PI) * 450];
  times(21, (i) =>
    c.draw(
      "Flower",
      [...wheel(8, leaf(30, 17, 0.2), { x: thread(i)[0], y: thread(i)[1] })],
      white,
      { shadow: { x: 0, y: 3, blur: 7, color: "#00000059" } },
    ),
  );
  c.draw("Flower hearts", times(21, (i) => oval(...thread(i), 6)).flat(), "#d8cfa8");
  c.write("Title", "भावपूर्ण श्रद्धांजलि", "Tiro Devanagari Hindi", 88, [540, 1010, 900], "#2b2b2e");
  c.write("Name", "स्व. नाम", "Tiro Devanagari Hindi", 62, [540, 1096, 900], "#2b2b2e");
  c.write("Years", "जन्म वर्ष से पुण्य वर्ष", "Tiro Devanagari Hindi", 36, [540, 1150, 900], "#5c5a56");
  c.write(
    "From",
    "शोकाकुल: आपका नाम एवं परिवार",
    "Tiro Devanagari Hindi",
    36,
    [540, 1236, 900],
    "#2b2b2e",
  );
  return c.ops;
}

// the last week: a face, a number, a mark to look for
export function appeal() {
  const c = card(1080, 1350, { colors: ["#2b5f8f", "#14324f"], angle: 170 });
  c.draw("Light panel", "M0 0H1080V300L0 470Z", "#f6f3e6");
  c.draw("Strip", "M0 470L1080 300V326L0 496Z", "#f0764a");
  c.surface("grain", 0.3);
  c.cut("The candidate", "youth", [730, 620], 700, { shadow: stand });
  c.draw("Foot", "M0 930L1080 890V1350H0Z", "#f6f3e6");
  c.draw("Foot strip", "M0 914L1080 874V892L0 932Z", "#f0764a");
  c.write("Title", "ਤੁਹਾਡਾ\nਆਪਣਾ", "Baloo Paaji 2", 170, [56, 196, 700], "#14324f", {
    align: "left",
    lineHeight: 0.98,
  });
  c.write(
    "Promise",
    "ਸਾਫ਼ ਪਾਣੀ, ਚੰਗੇ ਸਕੂਲ,\nਪੱਕੀਆਂ ਗਲੀਆਂ",
    "Baloo Paaji 2",
    46,
    [58, 620, 460],
    "#ffffff",
    { align: "left", lineHeight: 1.25 },
  );
  c.draw("Number box", box(58, 740, 240, 130), "#f0764a");
  c.write("Number", "ਨੰ. 4", "Baloo Paaji 2", 84, [178, 836, 230], "#14324f");
  c.write("Name", "ਤੁਹਾਡਾ ਨਾਮ", "Baloo Paaji 2", 128, [56, 1090, 700], "#14324f", { align: "left" });
  c.write("Post", "ਵਾਰਡ 7, ਨਗਰ ਕੌਂਸਲ", "Baloo Paaji 2", 50, [60, 1166, 700], "#2b5f8f", {
    align: "left",
  });
  c.write("Call", "ਇਸ ਨਿਸ਼ਾਨ ਨੂੰ ਲੱਭੋ", "Baloo Paaji 2", 44, [60, 1270, 700], "#14324f", {
    align: "left",
  });
  symbol(c, 890, 1140, 290);
  return c.ops;
}
