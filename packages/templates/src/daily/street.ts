import { beads, leaf, wheel } from "@arture/assets/festive";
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
  stroke,
  times,
} from "@arture/assets/pen";
import { card } from "../festive/card";

// a ball with its seam, and the page cracked where it hit
export function cricket() {
  const c = card(1080, 1350, "#f7f3e8");
  const r = dice(6);
  c.draw("Grass", "M0 1040H1080V1350H0Z", "#1e7a3c");
  const at: Pt = [820, 690];
  const crack = times(17, (i) => {
    const turn = i * 21 + r.from(-8, 8);
    const pts = times(
      7,
      (k): Pt => [
        Math.cos(turn) * k * 72 + r.from(-20, 20) * Math.sign(k),
        Math.sin(turn) * k * 72 + r.from(-20, 20) * Math.sign(k),
      ],
    );
    return put(
      stroke(pts, (t) => 15 * (1 - t) + 1),
      { x: at[0], y: at[1] },
    );
  }).flat();
  c.draw("Cracks", crack, "#1b1b1b");
  c.draw(
    "Ball",
    oval(...at, 236),
    { colors: ["#f4604a", "#b91f18", "#6e0c0a"], angle: 135 },
    { shadow: { x: 20, y: 40, blur: 50, color: "#1b1b1b80" } },
  );
  const seam = (off: number): Pt[] =>
    times(25, (i) => {
      const t = -1 + i / 12;
      return [
        at[0] + off + 74 * (1 - t * t) - 40,
        at[1] + t * 232 * Math.sqrt(1 - Math.max(0, (off - 20) / 300) ** 2),
      ];
    });
  c.draw("Seam", [...stroke(seam(-14), 5), ...stroke(seam(22), 5)], "#f6e7cf");
  c.draw(
    "Stitches",
    times(22, (i) => {
      const p = seam(4)[2 + Math.round(i * 0.95)]!;
      return stroke(
        [
          [p[0] - 17, p[1] - 5],
          [p[0] + 17, p[1] + 5],
        ],
        5,
      );
    }).flat(),
    "#f6e7cf",
  );
  c.write("Title", "GULLY\nCRICKET\nCUP", "Anton", 216, [52, 244, 1000], "#14213d", {
    align: "left",
    lineHeight: 1.04,
  });
  c.write(
    "Small line",
    "Six overs. Eight a side.\nOne broken window, maximum.",
    "Outfit",
    34,
    [56, 930, 560],
    "#14213d",
    { align: "left", weight: 600 },
  );
  c.write("When", "Saturday 17 and Sunday 18 April", "Outfit", 42, [56, 1130, 960], "#ffffff", {
    align: "left",
    weight: 700,
  });
  c.write("Where", "Shastri Ground, first ball 7 AM", "Outfit", 36, [56, 1186, 960], "#ffffff", {
    align: "left",
  });
  c.write(
    "Entry",
    "Entry ₹1,500 a team. Call Imran, your number",
    "Outfit",
    34,
    [56, 1278, 960],
    "#d8f5c8",
    { align: "left" },
  );
  return c.ops;
}

// a mirror ball dropped into a colour field
export function disco() {
  const c = card(1080, 1920, { colors: ["#ff5a1f", "#d4145a", "#3b0a63"], angle: 180 });
  c.surface("grain", 0.7);
  c.write("Title", "RETRO\nNIGHT", "Shrikhand", 268, [540, 330, 1120], "#ffe3b0", {
    lineHeight: 0.98,
  });
  c.cut("Mirror ball", "disco", [540, 1060], 860, {
    shadow: { x: 0, y: 40, blur: 80, color: "#21043aa6" },
  });
  const r = dice(3);
  c.draw(
    "Sparkles",
    times(13, () =>
      put(wheel(4, leaf(r.from(24, 66), 9, 0.9)), { x: r.from(70, 1010), y: r.from(620, 1480) }),
    ).flat(),
    "#fff6dc",
  );
  c.write(
    "Small line",
    "Film songs and funk, no requests after one",
    "Outfit",
    40,
    [540, 1610, 960],
    "#ffe3b0",
  );
  c.write("When", "Sat 27 Feb, 9 PM", "Shrikhand", 82, [540, 1726, 960], "#ffffff");
  c.write(
    "Where",
    "The Basement, Hill Road. ₹799 with a drink.",
    "Outfit",
    36,
    [540, 1796, 960],
    "#ffe3b0",
  );
  return c.ops;
}

// a job advert that sounds like the people who wrote it
export function hiring() {
  const c = card(1080, 1080, "#e9ecef");
  c.draw(
    "Chair",
    [
      ...round(
        [
          [640, 300],
          [890, 290],
          [912, 610],
          [650, 620],
        ],
        9,
      ),
      ...box(636, 640, 300, 62),
      ...box(656, 700, 16, 250),
      ...box(900, 700, 16, 250),
      ...box(636, 440, 18, 220),
    ],
    "#16324f",
    { shadow: { x: 30, y: 26, blur: 34, color: "#16324f40" } },
  );
  c.draw("Floor line", box(0, 950, 1080, 3), "#16324f");
  c.write("Title", "This\nchair\nis free.", "Bricolage Grotesque", 158, [56, 210, 700], "#16324f", {
    align: "left",
    lineHeight: 0.96,
    spacing: -6,
  });
  c.write("Role", "Accounts assistant, full time", "Outfit", 36, [60, 650, 540], "#16324f", {
    align: "left",
    weight: 700,
  });
  c.write(
    "Details",
    "Tally and GST, two years or more.\nMonday to Friday, home by six.\n₹28,000 to ₹35,000 a month.",
    "Outfit",
    30,
    [60, 706, 540],
    "#16324f",
    { align: "left", lineHeight: 1.45 },
  );
  c.write(
    "How",
    "Write to jobs@example.com by 31 January",
    "Outfit",
    29,
    [60, 1022, 900],
    "#16324f",
    { align: "left", weight: 600 },
  );
  return c.ops;
}

// a page from a squared exercise book, teacher's red pen included
export function tuition() {
  const c = card(1080, 1350, "#fdfcf4");
  c.draw(
    "Squares",
    [
      ...times(27, (i) => box(0, 30 + i * 50, 1080, 1.5)),
      ...times(22, (i) => box(30 + i * 50, 0, 1.5, 1350)),
    ].flat(),
    "#b7d3ea",
  );
  c.draw("Margin", box(128, 0, 3, 1350), "#e2455a");
  c.write("Sum", "7 × 8 = 54", "Caveat", 200, [160, 250, 860], "#1f3b8f", { align: "left" });
  c.draw(
    "Red ring",
    [
      ...stroke(
        times(
          40,
          (i): Pt => [
            770 + Math.cos(0.3 + i * 0.168) * (132 + i * 0.7),
            200 + Math.sin(0.3 + i * 0.168) * (98 + i * 0.4),
          ],
        ),
        8,
      ),
    ],
    "#d5202f",
  );
  c.write("Teacher", "56, beta. We’ll fix this.", "Caveat", 84, [1020, 394, 760], "#d5202f", {
    align: "right",
  });
  c.write("Title", "Maths\nwithout\ntears", "Archivo Black", 166, [160, 640, 880], "#14213d", {
    align: "left",
    lineHeight: 0.96,
    spacing: -5,
  });
  c.write(
    "Hindi",
    "कक्षा 8 से 12, सीबीएसई और राज्य बोर्ड",
    "Baloo 2",
    46,
    [162, 1060, 860],
    "#14213d",
    { align: "left" },
  );
  c.write(
    "Details",
    "Twelve to a batch. First week free.",
    "Outfit",
    38,
    [162, 1128, 860],
    "#14213d",
    { align: "left" },
  );
  c.draw("Label", box(160, 1176, 700, 96), "#ffd23f", { rotation: -1.2 });
  c.write("Call", "Verma Sir, your number", "Outfit", 46, [186, 1240, 660], "#14213d", {
    align: "left",
    weight: 700,
    rotation: -1.2,
  });
  return c.ops;
}

// one number, cut in half
export function sale() {
  const c = card(1080, 1080, "#111111");
  c.draw("Lower half", "M0 560L1080 470V1080H0Z", "#ff3b1f");
  c.write("Figure", "50%", "Archivo Black", 520, [540, 690, 1180], "#f7f3e8", {
    lineHeight: 1,
    spacing: -38,
  });
  c.draw("Cut", "M0 548L1080 458V486L0 576Z", "#111111");
  c.write("Title", "Half price, really.", "Archivo Black", 72, [56, 150, 960], "#ff3b1f", {
    align: "left",
    spacing: -2,
  });
  c.write(
    "Note",
    "Every kurta, every size, till Sunday night.",
    "Outfit",
    38,
    [58, 880, 960],
    "#111111",
    { align: "left", weight: 600 },
  );
  c.write("Shop", "Dhaaga, Linking Road", "Outfit", 34, [58, 1000, 500], "#111111", {
    align: "left",
    weight: 600,
  });
  c.write("Terms", "No exchange on sale days", "Outfit", 28, [1022, 1000, 420], "#111111", {
    align: "right",
  });
  return c.ops;
}

// words with a road running out of them
export function quote() {
  const c = card(1080, 1350, "#dfe7dc");
  c.surface("paper", 0.7);
  const road = (w: number): Ink =>
    stroke(
      times(60, (i): Pt => {
        const t = i / 59;
        return [540 + Math.sin(t * 8.2) * (70 + 330 * t), 560 + t * 860];
      }),
      (t) => w * (0.1 + t * t * 1.5),
    );
  c.draw("Far hills", "M0 640C180 540 300 600 470 556S800 520 1080 620V1350H0Z", "#9db8a3");
  c.draw("Near hills", "M0 800C260 660 420 760 620 700S900 690 1080 780V1350H0Z", "#55806a");
  c.draw("Road", road(150), "#f3efe2");
  c.draw(
    "Dashes on the road",
    times(24, (i) => {
      const t = 0.12 + i * 0.037;
      const at = (k: number): Pt => [540 + Math.sin(k * 8.2) * (70 + 330 * k), 560 + k * 860];
      return stroke([at(t), at(t + 0.008), at(t + 0.016)], 2 + t * t * 12);
    }).flat(),
    "#55806a",
  );
  c.write(
    "Title",
    "Keep going.\nThe road knows.",
    "Instrument Serif",
    142,
    [64, 210, 980],
    "#1e3a2f",
    { align: "left", lineHeight: 0.98 },
  );
  c.write("Hindi", "चलते रहो", "Kalam", 64, [68, 470, 600], "#1e3a2f", { align: "left" });
  return c.ops;
}

// a branch of blossom across an empty wall
export function yoga() {
  const c = card(1080, 1350, { colors: ["#eadfd8", "#d9c3bb"], angle: 180 });
  c.surface("paper", 0.6);
  c.cut("Blossom", "blossom", [600, 360], 1260, {
    shadow: { x: 30, y: 60, blur: 40, color: "#6b3f4040" },
  });
  c.write("Title", "Slow\nmornings", "Cormorant Garamond", 190, [64, 850, 980], "#4b2e35", {
    align: "left",
    lineHeight: 0.86,
  });
  c.write(
    "What",
    "Yoga and breathing for stiff backs and busy heads",
    "Outfit",
    34,
    [70, 1100, 760],
    "#4b2e35",
    { align: "left" },
  );
  c.write(
    "When",
    "Tuesday and Friday, 6.30 AM\nTerrace studio, Banjara Hills\n₹1,800 a month",
    "Outfit",
    32,
    [70, 1180, 700],
    "#7a4d55",
    { align: "left", lineHeight: 1.45 },
  );
  return c.ops;
}

// a plan of the flat does the selling
export function toLet() {
  const c = card(1080, 1080, "#0b3a66");
  c.draw(
    "Grid",
    [
      ...times(28, (i) => box(i * 40, 0, 1, 1080)),
      ...times(28, (i) => box(0, i * 40, 1080, 1)),
    ].flat(),
    "#ffffff1a",
  );
  const line = (width: number, color: string) => ({ stroke: { color, width } });
  c.draw(
    "Walls",
    "M480 126H1000M486 120V680M994 120V680M480 674H670M760 674H1000M746 120V310M746 380V494H842M920 494H1000M480 406H600M680 406H752",
    null,
    line(12, "#ffffff"),
  );
  const swing = (x: number, y: number, r: number) => `M${x} ${y - r}A${r} ${r} 0 0 1 ${x + r} ${y}`;
  c.draw(
    "Doors",
    [swing(670, 668, 90), swing(600, 400, 80), swing(842, 488, 78)].join(""),
    null,
    line(2.5, "#8fc7ff"),
  );
  const room = (name: string, x: number, y: number) =>
    c.write(name, name, "Space Grotesk", 27, [x, y, 220], "#cfe6ff");
  room("Hall", 610, 560);
  room("Bedroom", 616, 270);
  room("Bedroom two", 872, 310);
  room("Kitchen", 872, 592);
  c.write("Title", "2 BHK\nto let", "Space Grotesk", 138, [56, 226, 440], "#ffffff", {
    align: "left",
    lineHeight: 0.98,
    weight: 700,
    spacing: -6,
  });
  c.write("Price", "₹24,000", "Space Grotesk", 84, [58, 800, 480], "#ffd34d", {
    align: "left",
    weight: 700,
  });
  c.write("Price words", "a month, two months’ deposit", "Outfit", 30, [60, 850, 480], "#cfe6ff", {
    align: "left",
  });
  c.write(
    "Facts",
    "3rd floor with lift\nEast light, covered parking\nFamily or working people",
    "Outfit",
    32,
    [1022, 776, 480],
    "#ffffff",
    { align: "right", lineHeight: 1.45 },
  );
  c.write("Call", "Owner: Mrs Rao, your number", "Outfit", 36, [58, 1000, 900], "#ffffff", {
    align: "left",
    weight: 600,
  });
  return c.ops;
}

// spines on a shelf, each a strip of old cloth
export function books() {
  const c = card(1080, 1350, "#f2e6cc");
  const r = dice(12);
  const cloth = ["#9c2f27", "#1f4e5f", "#d08b28", "#3d5a3a", "#5c2b4f", "#c7522a", "#284b8c"];
  const shelf = (y: number, seed: number) => {
    let x = -20;
    let i = seed;
    while (x < 1080) {
      const w = r.from(44, 96);
      const h = r.from(300, 420);
      const fill = cloth[i++ % cloth.length]!;
      c.draw("Spine", box(x, y - h, w - 4, h), fill, {
        shadow: { x: 6, y: 0, blur: 10, color: "#2a170a66" },
      });
      c.draw(
        "Bands",
        [
          ...box(x, y - h + 34, w - 4, 6),
          ...box(x, y - h + 48, w - 4, 3),
          ...box(x, y - 52, w - 4, 6),
          ...(w > 66
            ? oval(x + w / 2 - 2, y - h / 2, 13)
            : box(x + w / 2 - 4, y - h / 2 - 50, 4, 100)),
        ],
        "#f2e6cc",
      );
      x += w;
    }
    c.draw("Shelf", box(0, y, 1080, 30), "#5a3418", {
      shadow: { x: 0, y: 12, blur: 20, color: "#2a170a66" },
    });
  };
  shelf(860, 0);
  shelf(1350, 3);
  c.surface("grain", 0.55);
  c.write("Title", "Sunday\nbook fair", "Abril Fatface", 186, [56, 210, 1000], "#8a241d", {
    align: "left",
    lineHeight: 0.92,
  });
  c.write(
    "Small line",
    "Bring two, take one, argue about the rest.",
    "Lora",
    40,
    [60, 452, 900],
    "#3b2414",
    { align: "left", italic: true },
  );
  c.draw("Card", box(560, 1000, 440, 230), "#f2e6cc", {
    rotation: 2,
    shadow: { x: 0, y: 14, blur: 24, color: "#2a170a80" },
  });
  c.write(
    "When",
    "7 February\n10 AM to 5 PM\nTown Library lawn",
    "Lora",
    38,
    [600, 1076, 380],
    "#3b2414",
    { align: "left", lineHeight: 1.4, rotation: 2, weight: 600 },
  );
  return c.ops;
}

// a pot made of its own throwing lines
export function pottery() {
  const c = card(1080, 1350, "#e6d3bd");
  c.surface("paper", 0.8);
  const side = (t: number) =>
    120 +
    190 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.04)) ** 0.9 -
    (t < 0.14 ? 40 * (1 - t / 0.14) : 0);
  const pot: Pt[] = [
    ...times(25, (i): Pt => [540 + side(i / 24), 520 + i * 25]),
    ...times(25, (i): Pt => [540 - side(1 - i / 24), 1120 - i * 25]),
  ];
  c.draw("Shadow", oval(600, 1136, 330, 30), "#5b2d1766", { blur: 18 });
  c.draw("Pot", round(pot, 6), { colors: ["#d9804f", "#a24a26", "#6e2c14"], angle: 90 });
  c.draw(
    "Throwing lines",
    times(22, (i) => {
      const t = 0.05 + i * 0.043;
      const w = side(t) - 16;
      const y = 520 + t * 600;
      return stroke(
        [
          [540 - w, y],
          [540 - w * 0.5, y + 12],
          [540, y + 16],
          [540 + w * 0.5, y + 12],
          [540 + w, y],
        ],
        3,
      );
    }).flat(),
    "#4f1d0b59",
  );
  c.draw("Mouth", oval(540, 522, 84, 20), "#3d1608");
  c.draw("Wheel", [...oval(540, 1134, 250, 26)], "#3a2b24");
  c.draw("Wheel top", oval(540, 1126, 240, 20), "#5d473c");
  c.write("Title", "Hands in clay", "Playfair Display", 142, [540, 226, 1040], "#4f1d0b");
  c.write(
    "Small line",
    "A Saturday at the wheel for people who sit at desks",
    "Outfit",
    34,
    [540, 300, 960],
    "#4f1d0b",
  );
  c.write(
    "When",
    "16 January, 11 AM to 2 PM. ₹1,200 with clay and tea.",
    "Outfit",
    34,
    [540, 1240, 980],
    "#4f1d0b",
    { weight: 600 },
  );
  c.write("Where", "Mitti Studio, Khirki", "Outfit", 32, [540, 1290, 900], "#8a4020");
  return c.ops;
}
