import { banana, frill, leaf, marigolds, modaks, rays, toran, wheel } from "@arture/assets/festive";
import { box, oval, type Pt, soft, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { HINDI } from "./parts";

const MARATHI = "गणेश चतुर्थीच्या हार्दिक शुभेच्छा";

// the idol on a stage of lights between banana trees
export function pandal() {
  const c = card(1080, 1350, { colors: ["#4a0d3a", "#8c1746", "#d8412f"], angle: 180 });
  c.draw("Beams", rays(26, 1300, 540, 620), "#ffb34a1f");
  c.draw("Halo edge", frill(44, 372, 540, 600), "#f8c24a");
  c.draw("Halo petals", wheel(44, leaf(64, 44, 0.6), { x: 540, y: 600, r: 318 }), "#d8412f");
  c.draw("Halo", oval(540, 600, 322), {
    colors: ["#fff6de", "#ffd98a", "#f5a62e"],
    at: [0, 0.6, 1],
    radial: true,
  });
  c.art("Left tree", banana(), { x: -170, y: 200, size: 0.66 });
  c.art("Right tree", banana(), { x: 1250, y: 200, size: 0.66, turn: 180, flip: true });
  c.picture("Ganesha", "/templates/ganesh.webp", [242, 300, 596, 752]);
  c.draw("Stage", [...soft(150, 1012, 780, 60, 18), ...soft(90, 1060, 900, 300, 20)], "#5c0d2c");
  c.draw("Stage edge", box(90, 1072, 900, 8), "#f8c24a");
  c.art("Garland", toran(1120, 4), { x: -20, y: -4 });
  c.write("Title", "गणपती बाप्पा मोरया", "Modak", 112, [540, 1190, 880], "#ffe7b0");
  c.write("Wish", MARATHI, HINDI, 48, [540, 1278, 860], "#ffd0b0");
  return c.ops;
}

// sweets, his favourite, piled under bold type
export function sweets() {
  const c = card(1080, 1080, "#0f6f74");
  c.draw(
    "Dots",
    times(13, (i) =>
      times(13, (j) => oval(45 + i * 82.5 + (j % 2) * 41, 45 + j * 82.5, 5)).flat(),
    ).flat(),
    "#ffffff1f",
  );
  c.write("Title", "मोरया!", "Modak", 340, [540, 420, 1040], "#ffc94a", {
    shadow: { x: 0, y: 14, blur: 0, color: "#0a4a4e" },
  });
  c.write("Wish", "बाप्पा आले, आनंद आला", HINDI, 60, [540, 538, 900], "#fff3d6");
  c.art("Sweets", modaks(), { x: 155, y: 530, size: 0.7 });
  c.art(
    "Flowers",
    marigolds(
      times(11, (i): Pt => [40 + i * 100, 1062]),
      46,
    ),
  );
  return c.ops;
}
