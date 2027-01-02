import { beads, leaf, wheel } from "@arture/assets/festive";
import { box, hole, oval, poly, put, spin, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { frill } from "../festive/ornament";
import { deep } from "../festive/type";

const fall = (color: string, y = 26, blur = 40) => ({ x: 0, y, blur, color });

// fruit seller's post: hot colour, hand-cut shapes, one joke
export function mango() {
  const c = card(1080, 1080, "#ffe14d");
  c.draw("Leaf shape", "M-40 640C160 380 420 420 560 640S940 900 1140 560V1120H-40Z", "#1f8a4c");
  c.cut("Mangoes", "cut-mango", [740, 580], 740, {
    rotation: 8,
    shadow: fall("#3b2a0066", 18, 24),
  });
  c.write("Title", "AAM\nWEEK", "Archivo Black", 232, [44, 236, 1000], "#e8391d", {
    align: "left",
    lineHeight: 0.86,
  });
  c.write("Hindi", "आम आदमी का आम", "Baloo 2", 60, [50, 888, 620], "#fff6cf", { align: "left" });
  c.write(
    "Offer",
    "Alphonso, ₹899 a dozen.\nFree delivery till Sunday.",
    "Outfit",
    32,
    [52, 950, 560],
    "#fff6cf",
    {
      ...{ align: "left", lineHeight: 1.35 },
    },
  );
  return c.ops;
}

// a small restaurant's lunch board
export function bowl() {
  const c = card(1080, 1350, "#7a1420");
  const tiles = times(6, (i) =>
    times(8, (j) =>
      poly(
        [i * 180 + 90, j * 180 - 0],
        [i * 180 + 180, j * 180 + 90],
        [i * 180 + 90, j * 180 + 180],
        [i * 180, j * 180 + 90],
      ),
    ),
  ).flat(2);
  c.draw(
    "Tiles",
    [
      ...tiles,
      ...times(6, (i) => times(8, (j) => hole(oval(i * 180 + 90, j * 180 + 90, 34)))).flat(2),
    ],
    "#8e1d29",
  );
  c.draw("Cream page", "M0 0H1080V560C820 650 260 650 0 560Z", "#fff1d6");
  c.cut("Curry", "curry", [560, 800], 980, { rotation: -6, shadow: fall("#2b0409b3", 30, 46) });
  c.write("Title", "Sunday\nlunch", "Abril Fatface", 190, [56, 226, 900], "#7a1420", {
    align: "left",
    lineHeight: 0.92,
  });
  c.write("Hours", "12 to 4 PM", "Outfit", 38, [1020, 104, 300], "#7a1420", {
    align: "right",
    weight: 700,
  });
  c.write("Dish", "Makhani, dal, jeera rice, two rotis", "Outfit", 36, [540, 1206, 960], "#fff1d6");
  c.write("Price", "₹320 a plate", "Abril Fatface", 62, [540, 1288, 700], "#ffc94d");
  return c.ops;
}

// a tea stall's board, in the two colours a sign painter had left
export function chai() {
  const c = card(1080, 1350, "#0f5b52");
  c.surface("paper", 0.7);
  c.draw("Yellow side", "M0 0H1080V620L0 820Z", "#f6c33c");
  c.cut("Kulhad chai", "kulhad", [800, 820], 560, { shadow: fall("#04231f99", 30, 50) });
  deep(
    c,
    [
      "Title",
      "Ek\ncutting\nchai",
      "Shrikhand",
      216,
      [56, 232, 800],
      "#b8231a",
      { align: "left", lineHeight: 0.92 },
    ],
    {
      ...{ side: "#5c0d08", by: 13, steps: 6 },
    },
  );
  c.write("Hindi", "बस दो मिनट और", "Baloo 2", 62, [60, 900, 480], "#ffe9ad", { align: "left" });
  const list = [
    ["Cutting", "₹12"],
    ["Kulhad", "₹25"],
    ["Bun maska", "₹40"],
  ] as const;
  list.forEach(([what, price], i) => {
    c.write(what, what, "Baloo 2", 46, [60, 1010 + i * 72, 300], "#ffffff", { align: "left" });
    c.write(`${what} price`, price, "Baloo 2", 46, [500, 1010 + i * 72, 160], "#f6c33c", {
      align: "right",
    });
  });
  c.write(
    "Place",
    "Opposite the old cinema, 6 AM to 11 PM",
    "Outfit",
    30,
    [60, 1288, 900],
    "#ffe9ad",
    { align: "left" },
  );
  return c.ops;
}

// breakfast set out like a product shot
export function dosa() {
  const c = card(1080, 1080, { colors: ["#ffd9a0", "#ffb463"], angle: 180 });
  c.surface("grain", 0.4);
  c.write("Title", "crisp.", "Bricolage Grotesque", 330, [540, 360, 1100], "#8b2e0b", {
    ...{ lineHeight: 1 },
    weight: 800,
    spacing: -16,
  });
  c.cut("Dosa and chutneys", "dosa", [548, 610], 960, { shadow: fall("#6b2a0066", 34, 46) });
  c.write("What", "Ghee roast dosa, six chutneys", "Outfit", 36, [60, 1010, 640], "#6a2408", {
    align: "left",
    weight: 600,
  });
  c.write("Price", "₹140", "Bricolage Grotesque", 64, [1020, 1016, 300], "#6a2408", {
    align: "right",
  });
  return c.ops;
}

// a dark kitchen, one heap of rice, type that will not sit still
export function biryani() {
  const c = card(1080, 1350, "#180d08");
  c.surface("grain", 0.5);
  c.draw("Warm light", oval(700, 820, 640), { colors: ["#c4501dcc", "#c4501d00"], radial: true });
  c.cut("Biryani", "biryani", [820, 990], 1060, { shadow: fall("#000000b3", 30, 60) });
  c.draw("Shade at the foot", "M0 1130H1080V1350H0Z", {
    colors: ["#180d0800", "#180d08e6"],
    angle: 180,
  });
  c.write("Title", "FRIDAY\nIS FOR\nBIRYANI", "Anton", 226, [52, 252, 980], "#ffc23d", {
    align: "left",
    lineHeight: 1,
  });
  c.draw("Offer", put(frill(20, 118, 0, 0), { x: 190, y: 1010 }), "#e2361f", { rotation: -8 });
  c.write("Offer words", "1 kg\n₹480", "Anton", 64, [190, 1000, 220], "#fff3d6", {
    lineHeight: 1.05,
  });
  c.write(
    "Order",
    "Order before noon, call your number",
    "Outfit",
    34,
    [56, 1290, 900],
    "#fff3d6",
    {
      align: "left",
    },
  );
  return c.ops;
}

// so little said that the samosa does the work
export function samosa() {
  const c = card(1080, 1080, "#f3ede1");
  c.cut("Samosas", "samosa", [640, 782], 900, { shadow: fall("#4a2a1059", 20, 30) });
  c.write("Title", "4 PM.\nSamosa.", "DM Serif Display", 168, [60, 226, 900], "#1f3d2b", {
    align: "left",
    lineHeight: 0.98,
  });
  c.write(
    "Note",
    "Made since 1974 and still\ngone by half past.",
    "Outfit",
    34,
    [64, 490, 500],
    "#1f3d2b",
    { align: "left", lineHeight: 1.35 },
  );
  c.write("Shop", "Mishra Snacks", "DM Serif Display", 40, [64, 1020, 400], "#c0401c", {
    align: "left",
  });
  return c.ops;
}

// the first day of a new shop
export function opening() {
  const c = card(1080, 1350, "#f9d5dd");
  c.draw(
    "Bunting",
    times(12, (i) => poly([i * 96 - 20, 0], [i * 96 + 60, 0], [i * 96 + 20, 96])).flat(),
    "#c81e4e",
  );
  c.draw(
    "Bunting between",
    times(12, (i) => poly([i * 96 + 28, 0], [i * 96 + 108, 0], [i * 96 + 68, 72])).flat(),
    "#ffb72b",
  );
  c.draw("Plate", oval(540, 1120, 620, 330), "#c81e4e");
  c.draw(
    "Plate rim",
    [...oval(540, 1120, 590, 306), ...hole(oval(540, 1120, 580, 297))],
    "#ffb72b",
  );
  c.cut("Gulab jamun", "gulab-jamun", [540, 890], 900, { shadow: fall("#5c082199", 30, 40) });
  c.write("Hindi", "शुभ उद्घाटन", "Yatra One", 150, [540, 270, 1000], "#c81e4e");
  c.write("Title", "We open on Friday", "Abril Fatface", 84, [540, 384, 1000], "#4a0a1e");
  c.write(
    "Offer",
    "First hundred through the door eat free",
    "Outfit",
    36,
    [540, 450, 960],
    "#4a0a1e",
  );
  c.write("Shop", "Rasraj Sweets, Station Road", "Abril Fatface", 50, [540, 1236, 900], "#ffffff");
  c.write("When", "10 AM onwards", "Outfit", 36, [540, 1290, 900], "#ffe3ea");
  return c.ops;
}

// one plate from above with a note for every bowl
export function thali() {
  const c = card(1240, 1754, "#163b2f");
  c.surface("paper", 0.6);
  c.draw("Ring of leaves", wheel(44, leaf(70, 30), { x: 620, y: 860, r: 548 }), "#2c5e49");
  c.draw("Ring of dots", beads(88, 540, 5, { x: 620, y: 860 }), "#d9a441");
  c.cut("Thali", "thali", [620, 860], 980, { shadow: fall("#04140eb3", 30, 50) });
  c.write("Title", "Thali, no limits", "Abril Fatface", 138, [620, 190, 1140], "#f6e6c0");
  c.write(
    "Small line",
    "Twelve little bowls. Ask for any of them again.",
    "Outfit",
    36,
    [620, 260, 1100],
    "#d9a441",
  );
  const at = [
    ["Lunch", "12 to 3.30 PM", 250],
    ["Price", "₹320 a head", 620],
    ["Dinner", "7 to 10.30 PM", 990],
  ] as const;
  for (const [head, body, x] of at) {
    c.write(head, head, "Abril Fatface", 50, [x, 1530, 360], "#d9a441");
    c.write(`${head} words`, body, "Outfit", 38, [x, 1586, 360], "#f6e6c0");
  }
  c.write(
    "Place",
    "Annapurna Bhavan, 2nd floor, MG Road",
    "Outfit",
    34,
    [620, 1680, 1000],
    "#f6e6c0",
  );
  return c.ops;
}
