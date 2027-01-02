import { hole, oval, poly, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { frill } from "../festive/ornament";
import { deep } from "../festive/type";

const DEVA = "Tiro Devanagari Hindi";
const fall = (color: string, y = 26, blur = 40) => ({ x: 0, y, blur, color });

// the idol steps out in front of letters as tall as he is
export function royal() {
  const c = card(1080, 1350, { colors: ["#cf1660", "#8c0c49"], angle: 180 });
  deep(c, ["Title", "मोरया", "Baloo 2", 390, [540, 492, 1240], "#ffd23f", { lineHeight: 1 }], {
    ...{ side: "#6d0838", by: 26, steps: 9 },
  });
  c.surface("grain", 0.4);
  c.draw("Shadow on the floor", oval(560, 1292, 360, 30), "#4d062a99", { blur: 22 });
  c.cut("Ganesha", "ganesh-royal", [560, 846], 700, { shadow: fall("#4d062a80") });
  c.write("Small line", "गणपती बाप्पा", "Baloo 2", 84, [60, 104, 700], "#ffffff", { align: "left" });
  c.write("From", "शिवाजी चौक\nमित्र मंडळ", "Baloo 2", 36, [60, 1236, 300], "#ffffff", {
    ...{ align: "left", lineHeight: 1.15 },
  });
  return c.ops;
}

// a doorway cut from sheets of card, each one further back and deeper blue
export function doorway() {
  const c = card(1080, 1350, "#0d1440");
  const door = (half: number, top: number) => {
    const [l, r] = [540 - half, 540 + half];
    const bend = top + half * 0.9;
    return `M0 0H1080V1350H${r}V${bend}C${r} ${top + half * 0.35} ${540 + half * 0.42} ${top + half * 0.3} 540 ${top}C${540 - half * 0.42} ${top + half * 0.3} ${l} ${top + half * 0.35} ${l} ${bend}V1350H0Z`;
  };
  c.draw("Glow", oval(540, 760, 420), { colors: ["#ffcf70", "#ffcf7000"], radial: true });
  const sheets: [number, number, string][] = [
    [300, 300, "#1d2a7a"],
    [360, 220, "#2b3fa6"],
    [420, 140, "#3f5bd0"],
    [480, 60, "#f3b13c"],
  ];
  for (const [half, top, fill] of sheets) {
    c.draw("Sheet", door(half, top), fill, {
      fillRule: "evenodd",
      shadow: fall("#050a2acc", 10, 30),
    });
  }
  c.cut("Krishna", "krishna", [540, 760], 360, { shadow: fall("#050a2acc", 20, 36) });
  c.draw("Step", "M0 1210H1080V1350H0Z", "#f3b13c", { shadow: fall("#050a2acc", -8, 30) });
  c.write("Title", "जन्माष्टमी की शुभकामनाएँ", "Yatra One", 74, [540, 1302, 1020], "#1d2a7a");
  return c.ops;
}

// ash, blue and one burning colour; the name stands behind his shoulders
export function ash() {
  const c = card(1080, 1350, "#e9e4da");
  c.surface("paper", 0.7);
  c.write("Title", "शिव", "Rozha One", 590, [540, 590, 1200], "#e2481f", { lineHeight: 1 });
  c.cut("Shiva", "shiva", [540, 896], 750, { shadow: fall("#3a1a1066") });
  c.write("Night", "महाशिवरात्रि\nॐ नमः शिवाय", DEVA, 42, [1028, 76, 340], "#1f2a37", {
    ...{ align: "right", lineHeight: 1.2 },
  });
  return c.ops;
}

// a shop's post for rakhi week
export function hamper() {
  const c = card(1080, 1080, "#fbe3dc");
  c.draw("Floor", "M0 700H1080V1080H0Z", "#c9365a");
  c.cut("Rakhi and sweets", "rakhi-tray", [590, 636], 860, { shadow: fall("#5c0f2880", 18, 30) });
  c.write("Title", "Rakhi, sorted.", "DM Serif Display", 130, [56, 166, 980], "#a51c43", {
    align: "left",
  });
  c.write(
    "What is inside",
    "Rakhi, roli, kaju katli and dry fruit",
    "Outfit",
    32,
    [62, 226, 900],
    "#5c2a36",
    {
      align: "left",
    },
  );
  c.draw("Price", frill(22, 104, 146, 850), "#ffd34d", { shadow: fall("#5c0f2859", 8, 16) });
  c.write("From", "from", "Outfit", 28, [146, 814, 160], "#7a1434");
  c.write("Price figure", "₹799", "DM Serif Display", 66, [146, 878, 190], "#7a1434");
  c.write("Shop", "Sneh Gifts, Indore", "Outfit", 32, [1020, 1030, 420], "#ffffff", {
    align: "right",
  });
  return c.ops;
}

// the plate is bigger than the page
export function laddu() {
  const c = card(1080, 1350, "#1f7a5a");
  c.surface("paper", 0.45);
  c.cut("Laddu", "laddu-plate", [850, 830], 1180, {
    rotation: -14,
    shadow: fall("#062b1eb3", 30, 50),
  });
  deep(
    c,
    [
      "Title",
      "Laddu\nfor all",
      "Shrikhand",
      210,
      [50, 232, 1000],
      "#ffe08a",
      { align: "left", lineHeight: 0.96 },
    ],
    {
      ...{ side: "#0b4733", by: 16, steps: 7 },
    },
  );
  c.write("Hindi", "श्री गणेश चतुर्थी", "Baloo 2", 62, [56, 540, 560], "#ffffff", { align: "left" });
  c.write(
    "Note",
    "Prasad after the\nevening aarti,\n7.30 PM in the hall",
    "Outfit",
    34,
    [56, 1230, 560],
    "#ffffff",
    {
      ...{ align: "left", lineHeight: 1.35 },
    },
  );
  return c.ops;
}

// fruit seller's post: hot colour, hand-cut shapes, one joke
export function mango() {
  const c = card(1080, 1080, "#ffe14d");
  c.draw("Leaf shape", "M-40 640C160 380 420 420 560 640S940 900 1140 560V1120H-40Z", "#1f8a4c");
  c.cut("Mangoes", "cut-mango", [650, 610], 800, {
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
  c.write(
    "Dish",
    "Paneer makhani, dal, jeera rice, two rotis",
    "Outfit",
    36,
    [540, 1206, 960],
    "#fff1d6",
  );
  c.write("Price", "₹320 a plate", "Abril Fatface", 62, [540, 1288, 700], "#ffc94d");
  return c.ops;
}

// lunch on a leaf, seen from above
export function leafMeal() {
  const c = card(1080, 1350, "#f5efdf");
  c.scene("Photo", "leaf-meal", [0, 0, 1080, 900], [0.5, 0.5, 1]);
  c.write("Title", "ഓണസദ്യ", "Manjari", 170, [56, 1070, 980], "#1e5c33", { align: "left" });
  c.write(
    "Small line",
    "Onam sadya, 26 dishes on one leaf",
    "DM Serif Display",
    48,
    [60, 1160, 980],
    "#8c3a12",
    { align: "left" },
  );
  c.write(
    "When",
    "12 September, 11.30 AM to 3 PM\nParish hall, Kakkanad. Passes ₹350.",
    "Outfit",
    32,
    [60, 1226, 960],
    "#3b3a2c",
    {
      ...{ align: "left", lineHeight: 1.4 },
    },
  );
  return c.ops;
}
