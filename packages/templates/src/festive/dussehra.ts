import { type Ink, oval, poly, put, round, times } from "@arture/assets/pen";
import { card } from "./card";
import { petal, wheel } from "./ornament";

const [INK, CREAM, GOLD, RED] = ["#3d0b12", "#fff0cf", "#ffc23a", "#d4201f"];
const c = card(1240, 1754, { colors: ["#ff9a1f", "#f4511e", "#a3151f"], angle: 180 });
const at = { x: 620, y: 930 };

c.group("Sun", () => {
  c.draw("Beams", wheel(20, poly([0, 0], [-60, -1500], [60, -1500]), at), "#ffd45a33");
  c.draw("Disc", oval(at.x, at.y, 430), { colors: ["#ffe37a", "#ffb52b"], radial: true });
});

// a paper giant with ten heads, as built on the festival ground
function head(x: number, y: number, k: number, skin: string, main = false) {
  const lay = (i: Ink) => put(i, { x, y, size: k });
  const both = (i: Ink): Ink => [...i, ...put(i, { flip: true, turn: 180 })];
  const crown = main ? RED : "#a3151f";
  c.group(main ? "Middle head" : "Head", () => {
    c.draw(
      "Crown",
      lay([
        ...round(
          [
            [-104, -86],
            [-96, -150],
            [-58, -196],
            [-30, -250],
            [0, -330],
            [30, -250],
            [58, -196],
            [96, -150],
            [104, -86],
          ],
          5,
        ),
        ...both(put(petal(70, 44, 0.8), { x: -92, y: -100, turn: -34 })),
      ]),
      crown,
    );
    c.draw(
      "Crown stones",
      lay([...oval(0, -196, 21, 30), ...both(oval(-54, -146, 13, 17)), ...oval(0, -286, 9)]),
      GOLD,
    );
    c.draw("Ears", lay(both(oval(-112, -6, 22, 34))), skin);
    c.draw("Ear rings", lay(both([...oval(-116, 44, 20)])), GOLD);
    c.draw(
      "Face",
      lay(
        round(
          [
            [-108, -92],
            [-116, 0],
            [-98, 74],
            [-54, 122],
            [0, 136],
            [54, 122],
            [98, 74],
            [116, 0],
            [108, -92],
            [0, -104],
          ],
          6,
        ),
      ),
      skin,
    );
    c.draw("Crown band", lay(poly([-114, -108], [114, -108], [114, -80], [-114, -80])), GOLD);
    c.draw("Band pearls", lay(times(9, (i) => oval(-100 + i * 25, -94, 7)).flat()), RED);
    c.draw(
      "Eyes",
      lay(
        both(
          round(
            [
              [-84, -22],
              [-52, -46],
              [-16, -20],
              [-50, -4],
            ],
            5,
          ),
        ),
      ),
      "#ffffff",
    );
    c.draw("Pupils", lay(both(oval(-48, -24, 13))), INK);
    c.draw(
      "Brows",
      lay(
        both(
          round(
            [
              [-96, -42],
              [-58, -70],
              [-12, -44],
              [-12, -56],
              [-56, -84],
              [-100, -58],
            ],
            6,
          ),
        ),
      ),
      INK,
    );
    c.draw("Mark", lay(petal(44, 16, 0.6)), RED);
    c.draw(
      "Moustache",
      lay(
        both(
          round(
            [
              [0, 34],
              [-42, 28],
              [-86, 44],
              [-118, 12],
              [-112, 52],
              [-76, 74],
              [-34, 62],
              [0, 50],
            ],
            6,
          ),
        ),
      ),
      INK,
    );
    c.draw(
      "Teeth",
      lay(
        round(
          [
            [-40, 74],
            [0, 82],
            [40, 74],
            [30, 98],
            [0, 106],
            [-30, 98],
          ],
          6,
        ),
      ),
      CREAM,
    );
  });
}
c.group("Ten heads", () => {
  const skins = ["#2f7f78", "#f7a23b", "#3f6fb0", "#e8604a"];
  for (const [i, dx, dy, k] of [
    [4, 512, 74, 0.5],
    [3, 410, 46, 0.58],
    [2, 298, 20, 0.68],
    [1, 176, 2, 0.8],
  ] as const) {
    head(620 - dx, 880 + dy, k, skins[(i + 1) % 4]!);
    if (i < 5) head(620 + dx, 880 + dy, k, skins[i % 4]!);
  }
  head(1216, 978, 0.44, skins[1]!);
  head(620, 880, 1.16, "#f2c063", true);
});

// flames rising over the lower half
const fire = (n: number, y: number, tall: number, seed: number): Ink => [
  ...times(n, (i) => {
    const w = 1240 / (n - 1);
    const h = tall * (0.62 + ((i * 37 + seed) % 10) / 22);
    return put(petal(h, w * 1.7, 0.9, 0.24), {
      x: i * w,
      y: y + 40,
      turn: ((i * 53 + seed) % 17) - 8,
    });
  }).flat(),
  ...poly([0, y], [1240, y], [1240, 1754], [0, 1754]),
];
c.group("Fire", () => {
  c.draw("Red flames", fire(13, 1240, 330, 3), "#c3161c");
  c.draw("Orange flames", fire(15, 1262, 250, 8), "#ff7a1a");
  c.draw("Yellow flames", fire(17, 1284, 170, 5), "#ffc531");
  c.draw("Ground", fire(19, 1300, 92, 2), INK);
});

const HINDI = "Tiro Devanagari Hindi";
c.write("Title", "विजयादशमी", "Amita", 184, [620, 250, 1140], INK);
c.write("Welcome", "रावण दहन और मेले में सपरिवार पधारें", HINDI, 50, [620, 356, 1040], INK);
c.group("Date and time", () => {
  c.write("Day", "मंगलवार", HINDI, 50, [300, 1468, 320], CREAM);
  c.write("Month", "अक्टूबर", HINDI, 40, [620, 1404, 240], CREAM);
  c.write("Date", "२०", "Amita", 104, [620, 1512, 240], GOLD);
  c.write("Time", "शाम ६ बजे", HINDI, 50, [940, 1468, 320], CREAM);
});
c.write("Address", "रामलीला मैदान, गांधी नगर, लखनऊ २२६००१", HINDI, 46, [620, 1636, 1060], CREAM);

export default c.ops;
