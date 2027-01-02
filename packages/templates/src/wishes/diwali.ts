import {
  both,
  diya,
  flame,
  lantern,
  leaf,
  marigolds,
  move,
  rangoli,
  rays,
  sparkler,
  toran,
  wheel,
} from "@arture/assets/festive";
import { box, dice, type Ink, oval, poly, put, round, times } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";
import { HINDI, specks } from "./parts";

// a street of old houses at night, every ledge lined with lamps
export function night() {
  const c = card(1080, 1350, { colors: ["#120a2e", "#33124a", "#7a2150", "#c8452f"], angle: 180 });
  c.draw("Stars", specks([0, 20, 1080, 620], 80, 4, 9, [[120, 250, 840, 340]]), "#ffe9b5", {
    opacity: 0.8,
  });
  const burst = (x: number, y: number, r: number, color: string, n = 18) =>
    c.draw(
      "Firework",
      [
        ...wheel(n, leaf(r * 0.52, r * 0.05, 1), { x, y, r: r * 0.4 }),
        ...wheel(n, oval(0, 0, r * 0.028), { x, y, r: r * 1.02, from: 180 / n }),
        ...wheel(n, oval(0, 0, r * 0.02), { x, y, r: r * 0.3 }),
      ],
      color,
    );
  c.group("Fireworks", () => {
    burst(212, 190, 170, "#ffc24a");
    burst(880, 150, 130, "#ff6f91");
    burst(930, 420, 92, "#7fe0d4", 14);
    burst(120, 486, 80, "#ffe9b5", 14);
  });
  // houses: x, width, top, colour
  const house = (x: number, w: number, top: number, wall: string, lit: string, domed = false) =>
    c.group("House", () => {
      const roof: Ink = domed
        ? round(
            both(
              [
                [x + w / 2, top - w * 0.62],
                [x + w * 0.34, top - w * 0.44],
                [x + w * 0.16, top - w * 0.2],
                [x + w * 0.2, top + 4],
                [x + w / 2, top + 8],
              ],
              x + w / 2,
            ),
            6,
          )
        : times(Math.round(w / 34), (i) => oval(x + 17 + i * 34, top + 2, 15, 20)).flat();
      c.draw("Wall", [...box(x, top, w, 1360 - top), ...roof], wall);
      const cols = Math.max(2, Math.round(w / 92));
      const win = (i: number, y: number): Ink => {
        const cx = x + ((i + 0.5) * w) / cols;
        return [
          ...poly(
            [cx - 24, y + 84],
            [cx - 24, y + 30],
            [cx - 15, y + 10],
            [cx, y],
            [cx + 15, y + 10],
            [cx + 24, y + 30],
            [cx + 24, y + 84],
          ),
        ];
      };
      const rows = times(3, (r) => top + 50 + r * 168).filter((y) => y < 1180);
      c.draw(
        "Windows",
        rows.flatMap((y) => times(cols, (i) => win(i, y)).flat()),
        lit,
      );
      c.draw(
        "Ledges",
        rows.flatMap((y) => box(x - 8, y + 104, w + 16, 12)),
        "#00000044",
      );
      c.draw(
        "Lamps",
        rows.flatMap((y) =>
          times(Math.round(w / 30), (i) =>
            put(flame(24, 11), { x: x + 15 + i * 30, y: y + 103 }),
          ).flat(),
        ),
        "#ffc24a",
      );
    });
  house(-30, 250, 800, "#4a1747", "#ff9f45");
  house(860, 260, 760, "#4a1747", "#ff9f45");
  house(160, 230, 870, "#6b1e4d", "#ffb95c", true);
  house(700, 220, 850, "#6b1e4d", "#ffb95c", true);
  house(360, 360, 930, "#8c2748", "#ffd27a", true);
  c.art(
    "Front lamps",
    times(5, (i) =>
      move(diya(i % 2 ? ["#b3265f", "#7c1f48", "#ffd27a"] : undefined), {
        x: -30 + i * 228,
        y: 1150 - Math.abs(i - 2) * -14,
        size: 0.24,
      }),
    ).flat(),
  );
  c.write("Title", "शुभ\nदीपावली", "Amita", 178, [540, 420, 900], "#fff1d0", { lineHeight: 1.06 });
  c.write("Wish", "रोशनी, मिठास और अपनों का साथ", HINDI, 46, [540, 690, 860], "#ffd9a8");
  return c.ops;
}

// one word as large as the page allows, its dot a lamp
export function word() {
  const c = card(1080, 1080, "#c8311f");
  c.draw("Beams", rays(28, 1000, 540, 660), "#d63c22");
  c.art("Rangoli", rangoli.petals(["#e85a24", "#f6a11f", "#ffe2a3", "#8f1d1d", "#a3231a"]), {
    x: 40,
    y: 560,
    size: 1,
  });
  c.draw("Ground", box(0, 926, 1080, 154), "#8f1d1d");
  c.write("Title", "दिवाली", "Modak", 330, [540, 420, 1060], "#fff3d6", {
    shadow: { x: 0, y: 12, blur: 0, color: "#8f1d1d" },
  });
  c.write("Over the title", "HAPPY", "Archivo Black", 64, [540, 122, 800], "#ffc94a", {
    spacing: 26,
  });
  c.art("Lamp", diya(["#7c1f14", "#4f100b", "#ffc94a"]), { x: 290, y: 512, size: 0.5 });
  c.write("Wish", "May your home be full of light", "Fraunces", 42, [540, 1018, 900], "#ffe9c2");
  return c.ops;
}

// paper cut layers in calm colours, for a story
export function paper() {
  const c = card(1080, 1920, "#f6ead7");
  const ring = (r: number, n: number, fill: string) =>
    c.draw(
      "Paper",
      [
        ...oval(540, 1920, r * 1.035),
        ...wheel(n, leaf(r * 0.17, (r * 6.9) / n, 0.5), { x: 540, y: 1920, r: r * 0.985 }),
      ],
      fill,
      { shadow: { x: 0, y: -4, blur: 26, color: "#3a1a1240" } },
    );
  c.group("Paper layers", () => {
    ring(960, 36, "#e8b04a");
    ring(800, 32, "#d9622b");
    ring(640, 28, "#b52a3a");
    ring(480, 24, "#6b1d45");
    ring(320, 18, "#33143f");
  });
  c.art("Lamp", diya(["#e8b04a", "#a86a1a", "#fff3d6"]), { x: 330, y: 1480, size: 0.42 });
  c.art("Lantern", lantern(["#d9622b", "#e8b04a", "#b52a3a", "#fff3d6"]), {
    x: 60,
    y: -10,
    size: 0.42,
  });
  c.art("Small lantern", lantern(["#6b1d45", "#d9622b", "#33143f", "#ffe2a3"]), {
    x: 800,
    y: -10,
    size: 0.3,
  });
  c.write("Small line", "WARM WISHES ON", "Geist", 34, [540, 470, 800], "#8c5a3a", { spacing: 9 });
  c.write("Title", "Diwali", "Instrument Serif", 300, [540, 700, 1000], "#33143f");
  c.write("Hindi", "दीपावली की हार्दिक शुभकामनाएँ", HINDI, 50, [540, 800, 960], "#b52a3a");
  return c.ops;
}

// a family under a doorway garland
export function family() {
  const c = card(1080, 1350, { colors: ["#7a1030", "#4f0a2a"], angle: 180 });
  const d = dice(5);
  c.draw(
    "Gold dust",
    times(80, () => oval(d.from(0, 1080), d.from(0, 1350), d.from(1, 4))).flat(),
    "#f6c65a",
    { opacity: 0.55 },
  );
  c.draw(
    "Arch edge",
    "M150 980V470C150 372 240 330 320 318C330 270 440 236 540 176C640 236 750 270 760 318C840 330 930 372 930 470V980Z",
    "#f6c65a",
  );
  c.photo("lady", [172, 216, 736, 764], CUT.arch, "#ffe2b0");
  c.art("Garland", toran(1120, 4), { x: -20, y: -6 });
  c.art("Left sparkler", sparkler(), { x: 150, y: 830, size: 0.24, turn: 90 });
  c.art("Right sparkler", sparkler(), { x: 930, y: 830, size: 0.24 });
  c.art("Flowers", [
    ...marigolds(
      [
        [196, 984],
        [254, 1000],
        [826, 1000],
        [884, 984],
      ],
      40,
    ),
    ...marigolds(
      [
        [224, 1014],
        [856, 1014],
      ],
      30,
      ["#a3122f", "#d8264a", "#ff7c8f"],
    ),
  ]);
  c.write("Title", "शुभ दीपावली", "Amita", 138, [540, 1142, 1000], "#ffe7b0");
  c.write("Wish", "From our family to yours", "Instrument Serif", 52, [540, 1222, 900], "#ffd0b0", {
    italic: true,
  });
  c.write("Name", "THE MEHTA FAMILY", "Geist", 32, [540, 1288, 900], "#f6c65a", { spacing: 9 });
  return c.ops;
}
