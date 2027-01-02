import { card } from "../festive/card";

const WHITE = "#ffffff";

// a cloud of colour with the word set as wide as the page
export function cloud() {
  const c = card(1080, 1350, "#3a1040");
  c.scene("Photo", "holi-crowd", [0, 0, 1080, 1350], [0.5, 0.3, 1]);
  c.draw("Shade", "M0 0H1080V1350H0Z", {
    colors: ["#3a104000", "#3a104000", "#2a0a38e0"],
    angle: 180,
  });
  c.write("Title", "HOLI", "Anton", 560, [540, 640, 1120], WHITE, {
    blend: "overlay",
    lineHeight: 1,
  });
  c.write("Title again", "HOLI", "Anton", 560, [540, 640, 1120], "#ffffffd9", { lineHeight: 1 });
  c.write("Hindi", "बुरा न मानो, होली है", "Baloo 2", 66, [60, 1130, 960], WHITE, { align: "left" });
  c.write("When", "Tuesday 23 March, 10 AM to 3 PM", "Outfit", 30, [60, 1200, 700], WHITE, {
    align: "left",
  });
  c.write("Where", "Clubhouse lawn, Palm Residency", "Outfit", 30, [60, 1246, 700], WHITE, {
    align: "left",
  });
  c.surface("grain", 0.35);
  return c.ops;
}

// a print in the manner of the old schools: a strict grid, one picture, two sizes of type
export function grid() {
  const c = card(1080, 1350, "#f3f0ea");
  c.scene("Photo", "holi-bowls", [330, 400, 750, 950], [0.5, 0.45, 1.25]);
  c.write("Title", "Holi", "Archivo Black", 330, [44, 330, 1000], "#d81e5b", {
    ...{ align: "left", spacing: -14 },
  });
  c.write("Hindi", "होली की\nहार्दिक\nशुभकामनाएँ", "Anek Devanagari", 48, [52, 462, 262], "#1d1b20", {
    ...{ align: "left", lineHeight: 1.25 },
  });
  c.write(
    "Note",
    "Lal, gulabi,\nneela, peela.\nPick one and\nfind a friend.",
    "Space Grotesk",
    29,
    [52, 1142, 262],
    "#1d1b20",
    {
      ...{ align: "left", lineHeight: 1.35 },
    },
  );
  c.write("Day", "Gulal", "Archivo Black", 62, [52, 1020, 262], "#d81e5b", { align: "left" });
  c.draw("Rule", "M52 1062H290V1068H52Z", "#1d1b20");
  return c.ops;
}

// music poster: smoke printed in two inks with heavy grain
export function rave() {
  const c = card(1080, 1920, "#ff3d81");
  c.scene("Photo", "holi-smoke", [0, 0, 1080, 1920], [0.62, 0.4, 1.1], {
    adjust: { gray: 1, contrast: 1.9 },
  });
  c.draw(
    "Pink ink",
    "M0 0H1080V1920H0Z",
    { colors: ["#ff2d78", "#ff7a1a"], angle: 160 },
    { blend: "screen", opacity: 0.25 },
  );
  c.draw("Violet ink", "M0 0H1080V1920H0Z", "#ff5fa0", { blend: "multiply" });
  c.surface("grain", 0.6);
  c.write("Title", "RANG\nBARSE\nLIVE", "Anton", 372, [54, 560, 1010], "#fff26b", {
    align: "left",
    lineHeight: 1.02,
  });
  c.write("Side", "Dhol, DJs and organic colour", "Space Grotesk", 46, [60, 1420, 900], "#fff26b", {
    align: "left",
    weight: 700,
  });
  c.draw("Rule", "M60 1470H1020V1476H60Z", "#fff26b");
  c.write("When", "23 March\n11 AM onwards", "Space Grotesk", 42, [60, 1560, 460], "#fff26b", {
    align: "left",
    weight: 700,
  });
  c.write("Where", "Riverside Grounds\nPune", "Space Grotesk", 42, [1020, 1560, 460], "#fff26b", {
    align: "right",
    weight: 700,
  });
  c.write("Price", "Entry ₹499, under 12 free", "Space Grotesk", 36, [60, 1790, 900], "#fff26b", {
    align: "left",
    weight: 700,
  });
  return c.ops;
}
