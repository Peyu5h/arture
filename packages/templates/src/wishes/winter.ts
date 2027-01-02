import { bauble, bells, paperStar, tree, wheel } from "@arture/assets/festive";
import { box, dice, oval, poly, round, times } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";
import { firework, specks } from "./parts";

const hills = (c: ReturnType<typeof card>, w: number, y: number, h: number, fills: string[]) =>
  c.group("Snow hills", () => {
    for (const [i, fill] of fills.entries())
      c.draw(
        "Snow",
        round(
          [
            [-60, h + 40],
            [-60, y + i * 90],
            [w * 0.25, y - 50 + i * 100],
            [w * 0.55, y + 40 + i * 80],
            [w * 0.8, y - 30 + i * 90],
            [w + 60, y + 30 + i * 80],
            [w + 60, h + 40],
          ],
          7,
        ),
        fill,
      );
  });

// one tree on a quiet night
export function treeNight() {
  const c = card(1080, 1350, { colors: ["#0b1f3f", "#1d4a6b", "#4f8aa3"], angle: 180 });
  c.draw("Moon", oval(890, 480, 80), "#fff3d0");
  c.draw("Snowfall", specks([0, 0, 1080, 1100], 150, 6, 31, [[50, 120, 980, 260]]), "#ffffff", {
    opacity: 0.85,
  });
  hills(c, 1080, 1020, 1350, ["#b9d6e4", "#e3f0f6", "#ffffff"]);
  const fir = (x: number, y: number, size: number) =>
    c.art("Small fir", tree(["#0e4a4a", "#145c58", "#145c58"], []), { x, y, size });
  fir(40, 800, 0.24);
  fir(850, 820, 0.26);
  c.art("Tree", tree(), { x: 250, y: 400, size: 0.58 });
  c.write("Title", "Merry Christmas", "Instrument Serif", 148, [540, 260, 1040], "#ffffff", {
    italic: true,
  });
  c.write("Wish", "Peace to your home tonight", "Geist", 40, [540, 350, 900], "#d3e6ee");
  return c.ops;
}

// glass balls on a flat red page
export function baubles() {
  const c = card(1080, 1080, "#b5121b");
  const hang: [number, number, number, string[]][] = [
    [20, -60, 0.6, ["#0f5b46", "#ffe6b0", "#e9ac34"]],
    [330, 20, 0.78, ["#f5efe2", "#c8213f", "#e9ac34"]],
    [740, -90, 0.56, ["#e9ac34", "#8c0f14", "#fff3d0"]],
  ];
  for (const [x, y, size, colours] of hang) c.art("Glass ball", bauble(colours), { x, y, size });
  c.write("Title", "MERRY\n& BRIGHT", "Abril Fatface", 156, [540, 856, 1040], "#fff3e0", {
    lineHeight: 0.98,
  });
  return c.ops;
}

// a paper star as it hangs over doors in goa and kerala
export function starPhoto() {
  const c = card(1080, 1350, "#0f5b46");
  c.draw("Light", oval(540, 420, 520), { colors: ["#ffd98a66", "#ffd98a00"], radial: true });
  c.draw("Thread", box(537, -10, 6, 120), "#ffd98a");
  c.art("Paper star", paperStar(), { x: 20, y: -90, size: 1.04 });
  c.photo("friend", [350, 246, 380, 380], CUT.round, "#fff3e0");
  c.art("Bells", bells(), { x: 400, y: 1040, size: 0.28 });
  c.write("Title", "Merry Christmas", "Playfair Display", 116, [540, 960, 1040], "#fff3e0", {
    italic: true,
  });
  c.write("Name", "With love from Rohan", "Geist", 42, [540, 1034, 900], "#ffd98a");
  return c.ops;
}

// the year as four doors of colour
export function yearBold() {
  const c = card(1080, 1080, "#111111");
  const tiles: [string, string, string, number, number][] = [
    ["2", "#e23d1b", "#ffe9d6", 0, 0],
    ["0", "#ffd23f", "#111111", 540, 0],
    ["2", "#1f5fd0", "#ffffff", 0, 540],
    ["8", "#11805f", "#fff3d6", 540, 540],
  ];
  for (const [digit, ground, ink, x, y] of tiles) {
    c.draw("Tile", box(x, y, 540, 540), ground);
    c.write("Digit", digit, "Archivo Black", 540, [x + 270, y + 462, 540], ink);
  }
  c.draw("Label", oval(540, 540, 150), "#111111");
  c.write("Title", "HAPPY\nNEW YEAR", "Archivo Black", 40, [540, 530, 280], "#ffffff", {
    lineHeight: 1.12,
  });
  return c.ops;
}

// fireworks over water
export function yearNight() {
  const c = card(1080, 1920, { colors: ["#070b1f", "#1a1747", "#4a2a6b"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 1100], 90, 4, 17), "#cfd5ff");
  for (const [x, y, r, color] of [
    [300, 420, 250, "#ffc24a"],
    [800, 300, 190, "#ff6f91"],
    [830, 780, 160, "#7fe0d4"],
    [180, 880, 130, "#ffffff"],
  ] as const)
    firework(c, x, y, r, color, 22);
  const d = dice(8);
  c.draw(
    "City",
    times(16, (i) => {
      const h = d.from(120, 380);
      return box(i * 70 - 10, 1380 - h, 74, h);
    }).flat(),
    "#0d0f2b",
  );
  c.draw(
    "Lit windows",
    times(90, () => box(d.from(0, 1070), d.from(1090, 1360), 7, 11)).flat(),
    "#ffd98a",
    { opacity: 0.8 },
  );
  c.draw("Water", box(0, 1380, 1080, 540), "#0a0d26");
  c.draw(
    "Reflections",
    times(26, (i) => box(d.from(0, 900), 1400 + i * 19, d.from(40, 200), 4)).flat(),
    "#ffc24a",
    { opacity: 0.28 },
  );
  c.write("Title", "2028", "Unbounded", 250, [540, 1640, 1060], "#ffffff", { weight: 800 });
  c.write("Wish", "Happy new year", "Instrument Serif", 92, [540, 1760, 900], "#ffc24a", {
    italic: true,
  });
  return c.ops;
}

// a name and a wish for the office
export function yearHindi() {
  const c = card(1080, 1350, "#f7f1e4");
  c.draw("Sun", oval(540, 640, 300), "#f2711c");
  c.draw("Horizon", box(0, 640, 1080, 710), "#f7f1e4");
  c.draw(
    "Rays",
    wheel(17, poly([-7, -350], [7, -350], [3, -470], [-3, -470]), {
      x: 540,
      y: 640,
      from: -84,
      over: 178.5,
    }),
    "#f2711c",
  );
  c.draw(
    "Water lines",
    times(7, (i) => box(240 + i * 42, 664 + i * 30, 600 - i * 84, 8)).flat(),
    "#f2711c",
  );
  c.write("Title", "नव वर्ष\nमंगलमय हो", "Rozha One", 156, [540, 1010, 1020], "#3a1410", {
    lineHeight: 1.1,
  });
  c.write("Wish", "A new sun, a clean page", "Fraunces", 46, [540, 1270, 900], "#9c4a1c");
  return c.ops;
}
