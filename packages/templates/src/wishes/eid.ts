import { crescent, fanous, mosque, star, tiles } from "@arture/assets/festive";
import { box, hole, oval, put } from "@arture/assets/pen";
import { card } from "../festive/card";
import { specks } from "./parts";

const URDU = "Noto Nastaliq Urdu";

// the new moon over the domes
export function eidMoon() {
  const c = card(1080, 1350, { colors: ["#0a2a43", "#0f5f6b", "#f2b35a"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 760], 80, 5, 41, [[200, 400, 680, 370]]), "#fff3d0");
  c.draw("Moon", put(crescent(400, 400, 210, 0.3), { x: 180, y: -110, size: 0.9 }), "#ffe3a3");
  c.art("Mosque", mosque("#08202f", "#ffd98a"), { x: 44, y: 682, size: 0.62 });
  c.art("Left lantern", fanous(), { x: 30, y: -40, size: 0.34 });
  c.art("Right lantern", fanous(["#e0a33a", "#ff9f6b", "#fff6d8"]), { x: 830, y: 60, size: 0.28 });
  c.draw("Ground", box(0, 1220, 1080, 130), "#08202f");
  c.write("Title", "ईद मुबारक", "Rozha One", 134, [540, 572, 900], "#ffffff");
  c.write("Urdu", "عید مبارک", URDU, 72, [540, 696, 600], "#ffe3a3", { lineHeight: 2.2 });
  c.write("Wish", "Peace and plenty to your table", "Geist", 38, [540, 1300, 900], "#ffe3a3");
  return c.ops;
}

// cut paper tiles and one line of nastaliq
export function eidTiles() {
  const c = card(1080, 1080, "#0d5c4d");
  c.art("Tiles", tiles(1080, 1080, 180, "#14705f"));
  c.draw("Star edge", put(star(540, 540, 500, 16, 0.86), {}), "#e5b04a");
  c.draw("Star", star(540, 540, 482, 16, 0.86), "#fdf6e6");
  c.draw("Inner line", [...oval(540, 540, 388), ...hole(oval(540, 540, 382))], "#e5b04a");
  c.write("Title", "عید مبارک", URDU, 150, [540, 560, 720], "#0d5c4d", { lineHeight: 2.2 });
  c.write("English", "Eid Mubarak", "Fraunces", 62, [540, 760, 620], "#9a6a14");
  return c.ops;
}
