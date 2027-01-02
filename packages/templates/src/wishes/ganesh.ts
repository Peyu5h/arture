import { banana, frill, leaf, marigolds, modaks, rays, toran, wheel } from "@arture/assets/festive";
import { bow, box, oval, type Pt, soft, stroke, times } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";
import { HINDI, specks } from "./parts";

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

// his outline in one brush line, and nothing else
export function line() {
  const c = card(1080, 1080, "#fbf3e6");
  c.draw("Sun", oval(540, 430, 250), "#f6a11f");
  const fat = (t: number) => 9 + 22 * Math.sin(Math.PI * t);
  const pen = (pts: Pt[]) => stroke(pts, fat);
  c.group("Brush line", () => {
    c.draw(
      "Ears",
      [
        ...pen([
          [448, 330],
          [330, 250],
          [262, 330],
          [286, 460],
          [390, 510],
          [446, 450],
        ]),
        ...pen([
          [632, 330],
          [750, 250],
          [818, 330],
          [794, 460],
          [690, 510],
          [634, 450],
        ]),
      ],
      "#7a1420",
    );
    c.draw(
      "Head and trunk",
      pen([
        [470, 300],
        [500, 262],
        [540, 250],
        [580, 262],
        [612, 300],
        [622, 380],
        [592, 470],
        [566, 560],
        [560, 650],
        [520, 706],
        [452, 700],
        [428, 650],
        [456, 612],
        [492, 630],
      ]),
      "#7a1420",
    );
    c.draw(
      "Side",
      pen([
        [466, 316],
        [456, 390],
        [476, 460],
        [496, 520],
      ]),
      "#7a1420",
    );
    c.draw(
      "Tusk",
      pen([
        [616, 470],
        [660, 500],
        [690, 486],
      ]),
      "#7a1420",
    );
    c.draw(
      "Eyes",
      [
        ...pen([
          [478, 394],
          [500, 382],
          [520, 394],
        ]),
        ...pen([
          [562, 394],
          [584, 382],
          [604, 394],
        ]),
      ],
      "#7a1420",
    );
    c.draw(
      "Mark",
      [...leaf(64, 22, 0.8).map((o) => o)].flatMap((o) => [o]),
      "#c8213f",
      { x: 529, y: 268 },
    );
  });
  c.write("Title", "Ganpati Bappa Morya", "DM Serif Display", 84, [540, 870, 960], "#7a1420");
  c.write("Wish", "गणेश चतुर्थी की हार्दिक शुभकामनाएँ", HINDI, 46, [540, 956, 900], "#a8541f");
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

// a place for a photo of the idol at home
export function home() {
  const c = card(1080, 1350, "#fff3df");
  c.draw("Gold dust", specks([0, 0, 1080, 1350], 90, 4), "#e8b04a");
  c.draw("Arch edge", CUT.door, "#c8311f", { x: 138, y: 128, w: 804, h: 880, viewBox: [100, 100] });
  c.draw("Arch line", CUT.door, null, {
    x: 112,
    y: 100,
    w: 856,
    h: 934,
    viewBox: [100, 100],
    stroke: { color: "#e8a02e", width: 6 },
  });
  c.photo("lady", [162, 152, 756, 832], CUT.door, "#ffd98a");
  c.art(
    "Left flowers",
    marigolds(
      bow([150, 1000], [140, 560], -0.06, 9).map((b) => b.p),
      34,
    ),
  );
  c.art(
    "Right flowers",
    marigolds(
      bow([930, 1000], [940, 560], 0.06, 9).map((b) => b.p),
      34,
    ),
  );
  c.write("Title", "श्री गणेशाय नमः", "Amita", 104, [540, 1150, 980], "#9c1c1c");
  c.write("Wish", MARATHI, HINDI, 48, [540, 1230, 920], "#9c4a1c");
  c.write("Name", "PATIL PARIVAR", "Geist", 30, [540, 1292, 900], "#9c4a1c", { spacing: 9 });
  return c.ops;
}
