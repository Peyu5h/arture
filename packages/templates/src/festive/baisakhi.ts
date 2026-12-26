import {
  bow,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  round,
  spin,
  stroke,
  times,
} from "@arture/assets/pen";
import { card } from "./card";
import { petal, wheel } from "./ornament";

const [INK, CREAM, RED, TEAL, GOLD] = ["#4a1408", "#fff6da", "#d3222a", "#0d6b62", "#e59a12"];
const c = card(1240, 1754, { colors: ["#ffd23f", "#ffb020"], angle: 180 });

c.group("Sun", () => {
  c.draw(
    "Beams",
    wheel(18, poly([0, 0], [-70, -1500], [70, -1500]), { x: 620, y: 900 }),
    "#fff3b03d",
  );
  c.draw("Disc", oval(620, 900, 400), "#ffe98f");
});

// ears of wheat bending out from behind the drum
function wheat(
  n: number,
  foot: Pt,
  from: number,
  over: number,
  long: number,
  tone: [string, string],
) {
  const [stems, grain, light]: [Ink, Ink, Ink] = [[], [], []];
  times(n, (i) => {
    const turn = from + (over * i) / (n - 1);
    const tip = spin(turn - 90, long * (0.86 + ((i * 7) % 5) * 0.05), ...foot);
    const line = bow(foot, tip, turn / 420, 30);
    stems.push(
      ...stroke(
        line.map((l) => l.p),
        7,
      ),
    );
    times(9, (k) => {
      const l = line[29 - k * 1.2 > 0 ? Math.round(29 - k * 1.2) : 0]!;
      const near = line[Math.max(0, Math.round(29 - k * 1.2) - 1)]!;
      const lean = (Math.atan2(l.p[1] - near.p[1], l.p[0] - near.p[0]) * 180) / Math.PI + 90;
      for (const s of [-1, 1]) {
        const seed = put(petal(56, 21, 0.75), { x: l.p[0], y: l.p[1], turn: lean + s * 26 });
        (k % 2 ? grain : light).push(...seed);
        stems.push(...stroke([l.p, spin(lean - 90 + s * 17, 124, ...l.p)], 2.2));
      }
    });
  });
  c.draw("Stalks", stems, tone[0]);
  c.draw("Grain", grain, tone[1]);
  c.draw("Light grain", light, GOLD);
}
c.group("Wheat", () => {
  wheat(9, [620, 1330], -64, 128, 800, ["#a8690b", "#c97f0d"]);
  wheat(8, [620, 1330], -78, 156, 640, ["#8a540a", "#b56f0c"]);
});

// the dhol, a little tilted
c.group("Dhol", () => {
  const lay = (i: Ink) => put(i, { x: 620, y: 1010, turn: -14 });
  const side = (x: number, w: number, h: number) => oval(x, 0, w, h);
  c.draw(
    "Strap",
    stroke(
      bow([330, 1040], [900, 900], -0.62, 40).map((l) => l.p),
      30,
    ),
    TEAL,
  );
  c.draw(
    "Wood",
    lay(
      round(
        [
          [-262, -176],
          [-130, -226],
          [0, -240],
          [130, -226],
          [262, -176],
          [262, 176],
          [130, 226],
          [0, 240],
          [-130, 226],
          [-262, 176],
        ],
        6,
      ),
    ),
    { colors: ["#f0563c", RED, "#8f1018"], angle: 180 },
  );
  const ropes = times(9, (i) => {
    const y = (k: number) => -168 + k * 42;
    return [
      ...stroke(
        [
          [-256, y(i)],
          [0, y(i) * 1.36 + 26],
          [256, y(Math.min(8, i + 1))],
        ],
        7,
      ),
      ...stroke(
        [
          [-256, y(Math.min(8, i + 1))],
          [0, y(i) * 1.36 + 26],
          [256, y(i)],
        ],
        7,
      ),
    ];
  }).flat();
  c.draw("Ropes", lay(ropes), CREAM);
  c.draw(
    "Rope rings",
    lay(times(9, (i) => oval(0, (-168 + i * 42) * 1.36 + 26, 11, 15)).flat()),
    "#ffc531",
  );
  c.draw("Left rim", lay(side(-262, 76, 196)), "#7a3d0e");
  c.draw("Right rim", lay(side(262, 76, 196)), "#7a3d0e");
  c.draw("Right skin", lay(side(270, 62, 176)), { colors: ["#fff8e6", "#ecd2a0"], radial: true });
  c.draw("Right mark", lay(side(272, 26, 76)), INK);
  c.draw(
    "Sticks",
    [
      ...stroke(
        [
          [1010, 640],
          [936, 858],
        ],
        20,
      ),
      ...oval(934, 866, 18),
      ...stroke(
        bow([286, 720], [352, 930], 0.2, 14).map((l) => l.p),
        16,
      ),
    ],
    "#7a3d0e",
  );
  const tassel = (x: number, y: number): Ink => [
    ...oval(x, y, 24),
    ...times(7, (i) =>
      poly(
        [x - 18 + i * 6, y + 14],
        [x - 13 + i * 6, y + 14],
        [x - 20 + i * 8, y + 116],
        [x - 29 + i * 8, y + 116],
      ),
    ).flat(),
  ];
  c.draw("Tassels", [...tassel(420, 1214), ...tassel(852, 1160)], TEAL);
  c.draw("Tassel knots", [...oval(420, 1214, 13), ...oval(852, 1160, 13)], "#ffc531");
});

c.group("Ground", () => {
  const edge: Ink = [
    ...times(16, (i) =>
      poly([i * 82.7 - 41, 1380], [i * 82.7, 1326], [i * 82.7 + 41, 1380]),
    ).flat(),
    ...poly([0, 1378], [1240, 1378], [1240, 1754], [0, 1754]),
  ];
  c.draw("Red ground", edge, "#a8141f");
  c.draw(
    "Phulkari",
    times(16, (i) =>
      put(poly([0, -20], [15, 0], [0, 20], [-15, 0]), { x: i * 82.7, y: 1378 }),
    ).flat(),
    "#ffc531",
  );
});

const TEXT = "Tiro Gurmukhi";
c.write("Title", "ਵਿਸਾਖੀ ਮੇਲਾ", "Baloo Paaji 2", 178, [620, 262, 1140], RED);
c.write("Welcome", "ਭੰਗੜਾ, ਗਿੱਧਾ ਅਤੇ ਲੰਗਰ, ਸਾਰੇ ਪਰਿਵਾਰ ਨਾਲ ਆਓ", TEXT, 46, [620, 356, 1100], INK);
c.group("Date and time", () => {
  c.draw("Dividers", "M428 1446V1540M812 1446V1540", null, {
    stroke: { color: "#ffc53199", width: 2.4 },
  });
  c.write("Day", "ਬੁੱਧਵਾਰ", TEXT, 48, [250, 1508, 340], CREAM);
  c.write("Date", "14 ਅਪ੍ਰੈਲ", "Baloo Paaji 2", 66, [620, 1514, 360], "#ffc531");
  c.write("Time", "ਸ਼ਾਮ 5 ਵਜੇ", TEXT, 48, [990, 1508, 340], CREAM);
});
c.write("Address", "ਮੇਲਾ ਗਰਾਊਂਡ, ਰਣਜੀਤ ਐਵੇਨਿਊ, ਅੰਮ੍ਰਿਤਸਰ 143001", TEXT, 44, [620, 1650, 1080], CREAM);

export default c.ops;
