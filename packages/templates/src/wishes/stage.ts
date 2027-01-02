import { oval } from "@arture/assets/pen";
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
