import { bow, oval, type Pt, poly, put, round, stroke, times } from "@arture/assets/pen";
import { card } from "./card";
import { petal, wheel } from "./ornament";

const [INK, CREAM, CLAY, LEAF, SUN] = ["#5c140c", "#fff4d8", "#b8431c", "#2f7a35", "#ffc22e"];
const c = card(1240, 1754, { colors: ["#ffb52b", "#ff8a1e"], angle: 180 });
const at = { x: 620, y: 850 };

c.group("Sun", () => {
  c.draw("Long rays", wheel(16, petal(150, 74, 0.9, 0.3), { ...at, r: 416 }), "#fff0b8");
  c.draw(
    "Short rays",
    wheel(16, petal(100, 58, 0.9, 0.3), { ...at, r: 416, from: 11.25 }),
    "#e8431f",
  );
  c.draw("Sun rim", oval(at.x, at.y, 414), "#e8431f");
  c.draw("Sun", oval(at.x, at.y, 392), { colors: ["#fff2a8", "#ffd23d"], radial: true });
});

// sugar cane leaning in from both sides, its leaves over the top
function cane(foot: Pt, top: Pt, side: 1 | -1) {
  const line = bow(foot, top, 0.02 * side, 9).map((l) => l.p);
  const turn = (Math.atan2(top[1] - foot[1], top[0] - foot[0]) * 180) / Math.PI + 90;
  c.group("Sugar cane", () => {
    const blade = (dx: number, dy: number, bend: number) =>
      stroke(
        bow(top, [top[0] + dx, top[1] + dy], bend, 14).map((l) => l.p),
        (t) => 34 * Math.sin(Math.min(1, t * 1.6 + 0.24) * 1.57) * (1 - t ** 2.4),
      );
    c.draw(
      "Leaves behind",
      [...blade(-300, -40, 0.34), ...blade(280, -60, -0.36), ...blade(60, -330, -0.1)],
      "#1f5f2b",
    );
    c.draw("Stem", stroke(line, 46), { colors: ["#7a2a57", "#b3567a", "#5a1c43"], angle: 90 });
    c.draw(
      "Joints",
      line
        .slice(1, -1)
        .flatMap(([x, y]) => put(poly([-26, -6], [26, -6], [26, 6], [-26, 6]), { x, y, turn })),
      "#f3d9a6",
    );
    c.draw(
      "Leaves",
      [
        ...blade(-210, -210, 0.3),
        ...blade(220, -190, -0.3),
        ...blade(-240, 130, 0.42),
        ...blade(240, 110, -0.42),
      ],
      LEAF,
    );
  });
}
cane([-10, 1420], [196, 640], 1);
cane([1250, 1420], [1044, 640], -1);

c.group("Pot", () => {
  c.draw(
    "Turmeric leaves",
    [-64, -34, 34, 64].flatMap((turn) =>
      put(petal(270, 86, 0.85), { x: 620 + turn * 2.2, y: 780, turn }),
    ),
    LEAF,
  );
  // rice boiling over is the moment the day is named after
  const foam: Pt[] = [
    [384, 812],
    [420, 716],
    [500, 650],
    [580, 676],
    [650, 622],
    [742, 668],
    [814, 706],
    [860, 806],
    [836, 912],
    [800, 984],
    [772, 900],
    [706, 858],
    [660, 940],
    [632, 1010],
    [600, 930],
    [560, 856],
    [486, 872],
    [462, 962],
    [430, 1040],
    [404, 940],
  ];
  c.draw(
    "Body",
    round(
      [
        [430, 826],
        [350, 906],
        [306, 1030],
        [340, 1168],
        [452, 1262],
        [620, 1286],
        [788, 1262],
        [900, 1168],
        [934, 1030],
        [890, 906],
        [810, 826],
      ],
      6,
    ),
    { colors: ["#8a2c10", "#d8602c", "#e98048", "#b8431c", "#7a240c"], angle: 90 },
  );
  c.draw(
    "Painted band",
    "M311 1000C420 1056 820 1056 929 1000L934 1066C820 1124 420 1124 307 1066Z",
    CREAM,
  );
  c.draw(
    "Painted leaves",
    times(13, (i) =>
      put(petal(40, 26, 0.5), {
        x: 344 + i * 46,
        y: 1078 + 20 * Math.sin((i / 12) * Math.PI),
        turn: 0,
      }),
    ).flat(),
    CLAY,
  );
  c.draw(
    "Dots",
    times(12, (i) => oval(382 + i * 43.3, 1150 + 30 * Math.sin((i / 11) * Math.PI), 8)).flat(),
    CREAM,
  );
  c.draw(
    "Rim",
    round(
      [
        [404, 786],
        [620, 770],
        [836, 786],
        [850, 826],
        [806, 856],
        [620, 866],
        [434, 856],
        [390, 826],
      ],
      7,
    ),
    { colors: ["#8a2c10", "#e98048", "#8a2c10"], angle: 90 },
  );
  c.draw("Foam", round(foam, 6), "#fffdf6");
  c.draw(
    "Foam shade",
    [
      [470, 760, 44],
      [590, 742, 58],
      [720, 760, 46],
      [540, 814, 30],
      [664, 822, 32],
      [790, 838, 24],
    ].flatMap(([x, y, r]) => oval(x!, y!, r!, r! * 0.72)),
    "#f3e4c4",
  );
  c.draw(
    "Rice",
    times(26, (i) =>
      put(oval(0, 0, 11, 5), {
        x: 440 + ((i * 97) % 370),
        y: 700 + ((i * 53) % 130),
        turn: i * 67,
      }),
    ).flat(),
    "#ffffff",
  );
});

// a kolam: one line that loops round its dots
c.group("Kolam", () => {
  c.draw("Ground", poly([0, 1300], [1240, 1300], [1240, 1754], [0, 1754]), INK);
  const loops = times(16, (i) => {
    const x = i * 82.6;
    return `M${x - 41} 1300C${x - 6} 1252 ${x + 6} 1252 ${x + 41} 1300C${x + 6} 1348 ${x - 6} 1348 ${x - 41} 1300`;
  }).join("");
  c.draw("Loops", loops, null, { stroke: { color: CREAM, width: 7, align: "center" } });
  c.draw("Loop dots", times(16, (i) => oval(i * 82.6, 1300, 8)).flat(), SUN);
});

const TEXT = "Tiro Tamil";
c.write("Title", "பொங்கல்!", "Arima", 168, [620, 214, 1120], INK);
c.write("Welcome", "விருந்துக்கு அன்புடன் அழைக்கிறோம்", TEXT, 42, [620, 306, 1000], INK);
c.group("Date and time", () => {
  c.draw("Dividers", "M428 1402V1502M812 1402V1502", null, {
    stroke: { color: "#ffc22e99", width: 2.4 },
  });
  c.write("Day", "வெள்ளி", TEXT, 42, [250, 1466, 340], CREAM);
  c.write("Date", "தை 1\nஜனவரி 15", TEXT, 44, [620, 1440, 360], SUN);
  c.write("Time", "காலை 7 மணி", TEXT, 42, [990, 1466, 340], CREAM);
});
c.write("Address", "14, மாட வீதி, மயிலாப்பூர், சென்னை 600004", TEXT, 44, [620, 1626, 1080], CREAM);

export default c.ops;
