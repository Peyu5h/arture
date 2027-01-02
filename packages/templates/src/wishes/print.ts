import { beads, bloom, gate, leaf, wheel } from "@arture/assets/festive";
import {
  box,
  hole,
  type Ink,
  oval,
  type Pt,
  poly,
  put,
  spin,
  stroke,
  times,
} from "@arture/assets/pen";
import { card } from "../festive/card";
import { frill } from "../festive/ornament";
import { deep } from "../festive/type";

const INK = "#1b1a17";

// the front page of a paper that never existed
export function news() {
  const c = card(1240, 1754, "#efe8d8");
  c.surface("paper", 0.9);
  const text = (name: string, words: string, [x, y, w]: [number, number, number], size = 28) =>
    c.write(name, words, "Lora", size, [x, y, w], INK, { align: "left", lineHeight: 1.42 });
  c.write("Paper", "The Morning Tricolour", "Abril Fatface", 100, [620, 150, 1140], INK);
  for (const [y, h] of [
    [188, 3],
    [236, 3],
    [244, 1],
  ] as const)
    c.draw("Rule", box(50, y, 1140, h), INK);
  c.write("Place", "Ward 14, Nagpur", "Lora", 28, [58, 224, 400], INK, { align: "left" });
  c.write("Day", "Sunday 15 August 2027", "Lora", 28, [620, 224, 500], INK);
  c.write("Price", "Price: one salute", "Lora", 28, [1182, 224, 400], INK, { align: "right" });
  c.write("Headline", "EIGHTY YEARS FREE", "Anton", 164, [620, 424, 1180], INK, { lineHeight: 1 });
  c.write("Hindi", "आज़ादी के अस्सी साल, और हम सब साथ", "Rozha One", 56, [620, 530, 1140], INK);
  c.draw("Picture ground", box(50, 580, 1140, 700), { colors: ["#9fb9c4", "#dfe3da"], angle: 180 });
  c.cut("Flag", "flag", [650, 992], 670, {});
  c.draw("Foot of the picture", box(50, 1280, 1140, 474), "#efe8d8");
  c.surface("grain", 0.4);
  c.write(
    "Caption",
    "Flag hoisting at the society gate, 8 AM sharp. Jalebi to follow.",
    "Lora",
    25,
    [58, 1324, 1120],
    INK,
    { align: "left", italic: true },
  );
  for (const x of [426, 812]) c.draw("Column rule", box(x, 1356, 1, 340), INK);
  c.write("First story", "Children to\nmarch at nine", "Abril Fatface", 38, [58, 1398, 350], INK, {
    align: "left",
    lineHeight: 1.1,
  });
  text("First words", "Forty-two small\ndrummers have promised\nto keep time.", [58, 1492, 350]);
  c.write(
    "Second story",
    "Quiz at eleven,\nprizes at noon",
    "Abril Fatface",
    38,
    [448, 1398, 350],
    INK,
    { align: "left", lineHeight: 1.1 },
  );
  text(
    "Second words",
    "Teams of three. Phones\nstay in the basket\nby the door.",
    [448, 1492, 350],
  );
  c.write("Third story", "Lunch for\neveryone", "Abril Fatface", 38, [834, 1398, 350], INK, {
    align: "left",
    lineHeight: 1.1,
  });
  text(
    "Third words",
    "Poori, aloo and a long\nqueue. Bring a plate\nand a new neighbour.",
    [834, 1492, 350],
  );
  return c.ops;
}

// a page of stamps with their edges still joined
export function stamps() {
  const c = card(1080, 1350, "#d9d2c3");
  c.surface("paper", 0.8);
  const edge = (w: number, h: number): Ink => {
    const [nx, ny] = [Math.round(w / 24), Math.round(h / 24)];
    return [
      ...box(-w / 2, -h / 2, w, h),
      ...times(nx, (i) =>
        [-1, 1].flatMap((s) => hole(oval(-w / 2 + (w / nx) * (i + 0.5), (s * h) / 2, 7))),
      ).flat(),
      ...times(ny, (i) =>
        [-1, 1].flatMap((s) => hole(oval((s * w) / 2, -h / 2 + (h / ny) * (i + 0.5), 7))),
      ).flat(),
    ];
  };
  const stamp = (
    name: string,
    x: number,
    y: number,
    [w, h]: [number, number],
    turn: number,
    ground: string,
    make: (at: (ink: Ink) => Ink) => void,
  ) =>
    c.group(name, () => {
      const at = (ink: Ink) => put(ink, { x, y, turn });
      c.draw("Paper", at(edge(w, h)), "#fbf7ec", {
        shadow: { x: 3, y: 10, blur: 16, color: "#4a3c2566" },
      });
      c.draw("Ground", at(box(-w / 2 + 24, -h / 2 + 24, w - 48, h - 48)), ground);
      make(at);
    });
  const hill = (pts: Pt[]) => poly(...pts);
  stamp("Gate stamp", 372, 430, [600, 700], -3, "#f08a24", (at) => {
    c.draw("Sun", at(oval(0, -40, 170)), "#ffd27a");
    for (const [fill, ink] of gate("#fbf7ec", "#b84a12"))
      c.draw("Gate", at(put(ink, { x: -200, y: -150, size: 0.5 })), fill);
  });
  stamp("Mountain stamp", 842, 300, [360, 440], 4, "#1f4f8f", (at) => {
    c.draw(
      "Back hills",
      at(
        hill([
          [-156, 120],
          [-60, -60],
          [10, 40],
          [70, -90],
          [156, 60],
          [156, 196],
          [-156, 196],
        ]),
      ),
      "#4f83c4",
    );
    c.draw(
      "Snow",
      at([
        ...hill([
          [-60, -60],
          [-92, 0],
          [-62, -12],
          [-34, 8],
          [-26, -12],
        ]),
        ...hill([
          [70, -90],
          [32, -18],
          [66, -34],
          [96, -8],
          [112, -24],
        ]),
      ]),
      "#fbf7ec",
    );
    c.draw(
      "Front hills",
      at(
        hill([
          [-156, 110],
          [-20, 60],
          [156, 130],
          [156, 196],
          [-156, 196],
        ]),
      ),
      "#12315e",
    );
  });
  stamp("Lotus stamp", 842, 760, [360, 400], -5, "#137a43", (at) => {
    c.draw(
      "Petals behind",
      at(times(9, (i) => put(leaf(128, 56, 0.6), { y: 70, turn: -80 + i * 20 })).flat()),
      "#f6b7c6",
    );
    c.draw(
      "Petals in front",
      at(times(5, (i) => put(leaf(104, 46, 0.6), { y: 76, turn: -52 + i * 26 })).flat()),
      "#e2457c",
    );
    c.draw(
      "Water",
      at([...box(-156, 82, 312, 8), ...box(-130, 104, 260, 6), ...box(-90, 124, 180, 5)]),
      "#fbf7ec",
    );
  });
  c.write("Title", "26 January", "DM Serif Display", 150, [70, 1066, 960], "#1f2f55", {
    align: "left",
  });
  c.write(
    "Hindi",
    "गणतंत्र दिवस की शुभकामनाएँ",
    "Tiro Devanagari Hindi",
    60,
    [74, 1156, 900],
    "#b84a12",
    { align: "left" },
  );
  c.write(
    "Note",
    "Posted with love to everyone who keeps\nthis big, loud, kind country running.",
    "Lora",
    34,
    [74, 1234, 900],
    "#1f2f55",
    { align: "left", lineHeight: 1.4 },
  );
  const mark: Ink = [
    ...[130, 104].flatMap((r) => [...oval(0, 0, r), ...hole(oval(0, 0, r - 5))]),
    ...times(4, (i) =>
      stroke(
        times(19, (k): Pt => [120 + k * 12, -48 + i * 32 + Math.sin(k * 1.05) * 9]),
        5,
      ),
    ).flat(),
  ];
  c.draw("Postmark", put(mark, { x: 650, y: 690, turn: -14 }), "#1b1a17b3");
  return c.ops;
}

// a box of sparklers from a shop your grandfather knew
export function label() {
  const c = card(1080, 1080, "#f2c230");
  c.draw("Frame", "M40 40H1040V1040H40ZM58 58H1022V1022H58Z", "#b3201f", { fillRule: "evenodd" });
  c.draw("Panel", box(76, 76, 928, 928), "#b3201f");
  c.draw(
    "Rays",
    times(20, (i) =>
      poly([540, 590], spin(i * 18 - 3.4, 820, 540, 590), spin(i * 18 + 3.4, 820, 540, 590)).map(
        (o) => o,
      ),
    ).flat(),
    "#d8432b",
    { opacity: 0.9 },
  );
  c.draw(
    "Dots of the screen",
    times(18, (y) =>
      times(18, (x) => oval(110 + x * 51 + (y % 2) * 25, 620 + y * 24, Math.min(12, y * 0.8))),
    ).flat(2),
    "#7d1116",
  );
  c.draw("Outside the panel", "M0 0H1080V1080H0ZM76 76V1004H1004V76Z", "#f2c230", {
    fillRule: "evenodd",
  });
  c.draw("Red line", "M40 40H1040V1040H40ZM58 58H1022V1022H58Z", "#b3201f", {
    fillRule: "evenodd",
  });
  const spark: Ink = [
    ...wheel(28, [...poly([-3, 0], [3, 0], [1, -150], [-1, -150])], { r: 20 }),
    ...wheel(14, bloom(0, 0, 13, 5, 0.3), { r: 190, from: 6 }),
    ...beads(28, 138, 5, { from: 6 }),
  ];
  c.draw("Sparks", put(spark, { x: 540, y: 560, size: 1.25 }), "#ffe48a");
  c.draw(
    "White heat",
    put([...wheel(16, leaf(70, 18, 0.9), { r: 6 }), ...oval(0, 0, 26)], { x: 540, y: 560 }),
    "#ffffff",
  );
  c.draw("Stick", poly([534, 580], [546, 580], [550, 876], [530, 876]), "#2a1512");
  deep(c, ["Title", "CHANDNI", "Abril Fatface", 176, [540, 262, 900], "#ffe48a", { spacing: 4 }], {
    side: "#4c0a0d",
    by: 12,
    steps: 6,
  });
  c.draw("Number", frill(26, 78, 200, 850), "#f2c230");
  c.write("Number figure", "No. 7", "Abril Fatface", 44, [200, 866, 150], "#7d1116");
  c.draw("Count", frill(26, 78, 880, 850), "#f2c230");
  c.write("Count figure", "10 pcs", "Abril Fatface", 38, [880, 864, 150], "#7d1116");
  c.write("Hindi", "शुभ दीपावली", "Rozha One", 86, [540, 966, 700], "#fff6da");
  c.surface("grain", 0.55);
  return c.ops;
}

// a garba pass torn from its book
export function ticket() {
  const c = card(1080, 1350, "#2b0f52");
  c.surface("paper", 0.6);
  const pass = (top: number, h: number): Ink => [...box(90, top, 900, h)];
  // half a circle out of an edge
  const bite = (x: number, y: number, from: number) =>
    hole(poly(...times(13, (i): Pt => spin(from + i * 15, 34, x, y))));
  const bites = (y: number) => [
    ...bite(90, y, -90),
    ...bite(990, y, 90),
    ...times(20, (i) => hole(oval(150 + i * 41, y, 5))).flat(),
  ];
  c.draw("Pass", put([...pass(110, 1130), ...bites(930)], { turn: 0 }), "#ffb21a", {
    shadow: { x: 0, y: 24, blur: 44, color: "#0d0320b3" },
  });
  c.draw("Picture", box(124, 144, 832, 560), "#d3164f");
  const ring = (r: number, n: number, ink: Ink) => wheel(n, ink, { x: 540, y: 704, r });
  c.draw(
    "Skirt",
    [...poly(...times(41, (i): Pt => spin(180 + i * 4.5, 392 + (i % 2) * 22, 540, 704)))],
    "#ffb21a",
  );
  c.draw(
    "Skirt band",
    poly(...times(41, (i): Pt => spin(180 + i * 4.5, 356, 540, 704))),
    "#0f8f78",
  );
  c.draw(
    "Skirt band two",
    poly(...times(41, (i): Pt => spin(180 + i * 4.5, 274, 540, 704))),
    "#2b0f52",
  );
  c.draw(
    "Skirt band three",
    poly(...times(41, (i): Pt => spin(180 + i * 4.5, 176, 540, 704))),
    "#ffb21a",
  );
  const half = (ink: Ink) => ink.filter((o) => o.at[1] < 690);
  c.draw(
    "Mirrors",
    [
      ...half(ring(375, 36, oval(0, 0, 9))),
      ...half(ring(315, 26, bloom(0, 0, 23, 8, 0.24))),
      ...half(ring(212, 18, leaf(42, 22))),
      ...half(ring(120, 16, bloom(0, 0, 18, 6, 0.24))),
    ],
    "#fff6e0",
  );
  c.draw("Below the picture", [...box(90, 704, 900, 100)], "#ffb21a");
  c.write("Title", "Garba pass", "Shrikhand", 128, [540, 812, 840], "#8c0d38");
  c.write("Gujarati", "રમો, પણ તાલમાં", "Baloo Bhai 2", 46, [540, 880, 800], "#2b0f52");
  const fact = (head: string, body: string, x: number, y: number) => {
    c.write(head, head, "Outfit", 24, [x, y, 260], "#8c0d38", { align: "left", weight: 600 });
    c.write(`${head} words`, body, "Outfit", 38, [x, y + 46, 270], "#2b0f52", {
      align: "left",
      weight: 700,
    });
  };
  fact("Night", "3 October", 140, 1016);
  fact("Gate", "7.30 PM", 430, 1016);
  fact("Row", "Any row", 700, 1016);
  c.write("Place", "Party Plot 9, Vadodara", "Outfit", 32, [140, 1180, 560], "#2b0f52", {
    align: "left",
  });
  c.write("Number", "No. 0417", "Space Grotesk", 32, [940, 1180, 260], "#8c0d38", {
    align: "right",
    weight: 700,
  });
  return c.ops;
}
