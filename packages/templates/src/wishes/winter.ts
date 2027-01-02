import { bauble, bells, paperStar, tree } from "@arture/assets/festive";
import { box, oval, round } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";
import { specks } from "./parts";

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
