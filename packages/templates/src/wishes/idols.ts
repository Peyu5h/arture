import { card } from "../festive/card";

const DEVA = "Tiro Devanagari Hindi";

// so close that the crown runs off the page
export function face() {
  const c = card(1080, 1920, "#1c0a06");
  c.scene("Photo", "ganesh-face", [0, 0, 1080, 1500], [0.51, 0.4, 1]);
  c.draw("Shade", "M0 0H1080V1500H0Z", {
    colors: ["#1c0a0600", "#1c0a0600", "#1c0a06"],
    angle: 180,
  });
  c.write("Title", "गणपती बाप्पा\nमोरया", "Yatra One", 176, [540, 1440, 1040], "#ffcf7a", {
    lineHeight: 1.02,
  });
  c.write("Wish", "बाप्पाच्या आगमनाच्या हार्दिक शुभेच्छा", DEVA, 44, [540, 1726, 960], "#f6e3c2");
  c.write("From", "पाटील परिवार, ठाणे", DEVA, 38, [540, 1800, 900], "#e0a458");
  return c.ops;
}

// the goddess full page, the words on a red band like the border of a sari
export function gold() {
  const c = card(1080, 1350, "#8c0f1e");
  c.scene("Photo", "durga-gold", [0, 0, 1080, 1060], [0.5, 0.3, 1]);
  c.draw("Shade", "M0 560H1080V1060H0Z", { colors: ["#5a071200", "#5a0712cc"], angle: 180 });
  c.draw("Band", "M0 1000H1080V1350H0Z", "#b3121f");
  c.draw("White border", "M0 1000H1080V1012H0ZM0 1024H1080V1028H0Z", "#fff7e6");
  c.write("Title", "শুভ মহাষ্টমী", "Galada", 150, [540, 1180, 1000], "#fff7e6");
  c.write(
    "Wish",
    "মা দুর্গার আশীর্বাদে সবার জীবন আলোয় ভরে উঠুক",
    "Tiro Bangla",
    38,
    [540, 1270, 980],
    "#ffe0a6",
  );
  return c.ops;
}

// a small cult-film title card
export function lingam() {
  const c = card(1080, 1350, "#0d0b10");
  c.scene("Photo", "lingam", [0, 0, 1080, 1350], [0.5, 0.5, 1]);
  c.draw("Shade", "M0 0H1080V1350H0Z", {
    colors: ["#0d0b1000", "#0d0b1000", "#0d0b10f2"],
    angle: 180,
  });
  c.write("Title", "हर हर\nमहादेव", "Rozha One", 150, [56, 1096, 700], "#f4efe6", {
    align: "left",
    lineHeight: 0.98,
  });
  c.write("Side", "महाशिवरात्रि", DEVA, 52, [1024, 1160, 400], "#ff9a3c", { align: "right" });
  c.write("Night", "रात्रि जागरण\n6 मार्च, रात 9 बजे से", DEVA, 32, [1024, 1224, 420], "#f4efe6", {
    align: "right",
    lineHeight: 1.35,
  });
  c.surface("grain", 0.3);
  return c.ops;
}

// peacock feathers from edge to edge with one line of old letters
export function feathers() {
  const c = card(1080, 1080, "#06121a");
  c.scene("Photo", "feather-close", [0, 0, 1080, 1080], [0.66, 0.5, 1]);
  c.draw("Shade", "M0 0H1080V1080H0Z", {
    colors: ["#06121ae6", "#06121a00", "#06121a00"],
    angle: 90,
  });
  c.write("Title", "जय श्री\nकृष्ण", "Amita", 150, [60, 250, 620], "#f2e2b0", {
    align: "left",
    lineHeight: 1.1,
  });
  c.write("Wish", "Happy\nJanmashtami", "Cormorant Garamond", 70, [60, 890, 620], "#ffffff", {
    ...{ align: "left", lineHeight: 0.98, italic: true },
  });
  return c.ops;
}

// the bird fills the page; the card sits in its tail
export function bird() {
  const c = card(1080, 1350, "#0e2a33");
  c.scene("Photo", "peacock-tail", [0, 0, 1080, 1350], [0.5, 0.5, 1]);
  c.draw("Label", "M560 860H1080V1230H560Z", "#0b3d91");
  c.write("Title", "Radhe\nRadhe", "Playfair Display", 124, [604, 986, 460], "#ffe7a8", {
    align: "left",
    lineHeight: 0.96,
  });
  c.write(
    "Wish",
    "Happy Janmashtami from\neveryone at Govind Dairy",
    "Outfit",
    29,
    [608, 1152, 440],
    "#ffffff",
    {
      ...{ align: "left", lineHeight: 1.35 },
    },
  );
  return c.ops;
}

// the goddess as wide as the page, the cry set behind her crown
export function devi() {
  const c = card(1080, 1350, { colors: ["#ffb400", "#f0620d"], angle: 180 });
  c.surface("grain", 0.45);
  c.write("Title", "जय माता दी", "Baloo 2", 236, [540, 250, 1080], "#b3081f", {
    lineHeight: 0.92,
  });
  c.cut("Goddess", "devi", [530, 870], 1100, {
    shadow: { x: 0, y: 10, blur: 50, color: "#7a1a0066" },
  });
  c.draw("Shade at the foot", "M0 1050H1080V1350H0Z", {
    colors: ["#5c050f00", "#5c050f"],
    angle: 180,
  });
  c.write("Wish", "शुभ नवरात्रि", "Baloo 2", 96, [540, 1300, 900], "#ffdf7a");
  return c.ops;
}

// one face in profile, in the dark, with the smallest line of type
export function profile() {
  const c = card(1080, 1920, "#0e0709");
  c.scene("Photo", "durga-profile", [0, 0, 1080, 1620], [0.5, 0.5, 1]);
  c.draw("Shade", "M0 0H1080V1620H0Z", {
    colors: ["#0e070900", "#0e070900", "#0e0709"],
    angle: 180,
  });
  c.write("Title", "শুভ\nবিজয়া", "Galada", 230, [60, 1510, 960], "#f4c56a", {
    align: "left",
    lineHeight: 0.95,
  });
  c.write("Wish", "আসছে বছর আবার হবে", "Tiro Bangla", 50, [66, 1840, 900], "#f7ead6", {
    align: "left",
  });
  return c.ops;
}
