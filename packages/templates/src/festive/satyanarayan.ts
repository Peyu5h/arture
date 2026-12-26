import { oval, poly, put, spin, times } from "@arture/assets/pen";
import { card } from "./card";
import { arch, border, GOLD } from "./ornament";

const [PAPER, INK, BRONZE] = ["#fbf4e4", "#7a1626", "#9a5c22"];
const WINDOW = arch(238, 1002, 560, 262, 1108);
const c = card(1240, 1754, PAPER);

c.group("Border", () => {
  c.draw("Outer line", border(1240, 1754, 44, 64), null, { stroke: { color: GOLD, width: 5 } });
  c.draw("Inner line", border(1240, 1754, 60, 60), null, { stroke: { color: GOLD, width: 2 } });
});
c.group("Arch", () => {
  c.draw("Outer edge", WINDOW, null, { stroke: { color: GOLD, width: 58, align: "center" } });
  c.draw("Gap", WINDOW, null, { stroke: { color: PAPER, width: 50, align: "center" } });
  c.draw(
    "Window",
    WINDOW,
    { colors: ["#ffeebc", "#2f8f93", "#08344a"], at: [0, 0.32, 1], radial: true },
    { stroke: { color: GOLD, width: 20, align: "center" } },
  );
});
c.group("Halo", () => {
  c.draw(
    "Light",
    oval(620, 456, 236),
    { colors: ["#fff3cf", "#ffeebc59"], radial: true },
    { stroke: { color: "#ffe3a0", width: 3 } },
  );
  // as long as the window leaves room for
  const rays = times(30, (i) => {
    const turn = i * 12;
    const [sx, sy] = spin(turn - 90, 1);
    let out = 250;
    while (((sx * out) / 366) ** 2 + ((456 + sy * out - 560) / (sy < 0 ? 300 : 900)) ** 2 < 1)
      out++;
    const long = Math.min(150, out - 250);
    const ray = poly([0, 0], [-6, -long / 2], [0, -long], [6, -long / 2]);
    return long < 24 ? [] : put(ray, { x: 620 + sx * 250, y: 456 + sy * 250, turn });
  }).flat();
  c.draw("Rays", rays, "#ffe3a0bf");
});
c.picture("Picture", "/templates/satyanarayan.webp", [296, 222, 648, 886]);

c.write("Blessing", "॥ श्री गणेशाय नमः ॥", "Tiro Devanagari Hindi", 36, [620, 138, 800], BRONZE);
c.write("Title", "श्री सत्यनारायण पूजा", "Amita", 120, [620, 1262, 1080], INK);
c.write(
  "Welcome",
  "आप सपरिवार सादर आमंत्रित हैं",
  "Tiro Devanagari Hindi",
  46,
  [620, 1344, 1000],
  BRONZE,
);
c.group("Date and time", () => {
  c.draw("Lines", "M196 1424H500M196 1518H500M740 1424H1044M740 1518H1044", null, {
    stroke: { color: "#9a5c2299", width: 2.4 },
  });
  c.write("Day", "शनिवार", "Tiro Devanagari Hindi", 52, [348, 1488, 300], INK);
  c.write("Month", "फ़रवरी", "Tiro Devanagari Hindi", 42, [620, 1420, 220], INK);
  c.write("Date", "२०", "Amita", 98, [620, 1526, 220], INK);
  c.write("Time", "सुबह १० बजे", "Tiro Devanagari Hindi", 52, [892, 1488, 300], INK);
});
c.write(
  "Address",
  "१२, शांति कुंज, सिविल लाइन्स, जयपुर ३०२००६",
  "Tiro Devanagari Hindi",
  44,
  [620, 1604, 1060],
  INK,
);
c.write(
  "Prasad and contact",
  "प्रसाद दोपहर १२:३० बजे से · संपर्क ९८७६५ ४३२१०",
  "Tiro Devanagari Hindi",
  38,
  [620, 1664, 1060],
  BRONZE,
);

export default c.ops;
