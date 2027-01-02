import { bloom, flame, leaf, wheel } from "@arture/assets/festive";
import { box, dice, hole, oval, poly, put, stroke, times } from "@arture/assets/pen";
import { CUT, card } from "../festive/card";
import { deep } from "../festive/type";

const fall = (color: string, y = 26, blur = 40) => ({ x: 0, y, blur, color });

// the cake alone on its own pink
export function cake() {
  const c = card(1080, 1080, "#f6c8d3");
  c.draw("Table", box(0, 850, 1080, 230), "#ef9fb4");
  c.cut("Cake", "cake", [806, 560], 500, {
    shadow: { x: -26, y: 20, blur: 44, color: "#8f2b4a59" },
  });
  c.write("Title", "Happy\nbirthday,\nMeera", "DM Serif Display", 122, [56, 330, 620], "#7d1638", {
    align: "left",
    lineHeight: 0.98,
  });
  c.write("Wish", "More cake than last year,\nplease.", "Outfit", 34, [60, 690, 460], "#7d1638", {
    align: "left",
    lineHeight: 1.35,
  });
  c.write("From", "Love, the third floor", "Outfit", 30, [60, 1000, 460], "#7d1638", {
    align: "left",
    weight: 600,
  });
  return c.ops;
}

// a bunch of balloons lifting the words off the ground
export function balloons() {
  const c = card(1080, 1350, { colors: ["#48b9e8", "#c9eefb"], angle: 180 });
  c.surface("grain", 0.3);
  c.cut("Balloons", "balloons", [540, 440], 1000);
  c.draw(
    "Strings",
    times(5, (i) =>
      stroke(
        [
          [528 + i * 6, 820],
          [500 + i * 20, 900],
          [300 + i * 120, 1010],
        ],
        2.4,
      ),
    ).flat(),
    "#35525f",
  );
  c.write("Title", "Happy birthday", "Pacifico", 142, [540, 1110, 1040], "#ffffff", {
    shadow: { x: 0, y: 6, blur: 14, color: "#1f5f7a80" },
  });
  c.write("Name", "Aarav is six today", "Baloo 2", 74, [540, 1226, 960], "#12475e");
  c.write("When", "Party at four, in the garden", "Outfit", 34, [540, 1288, 900], "#12475e");
  return c.ops;
}

// two figures as big as the page, candles standing on them
export function number() {
  const c = card(1080, 1350, "#2340d6");
  c.surface("grain", 0.5);
  deep(
    c,
    [
      "Figures",
      "30",
      "Archivo Black",
      720,
      [528, 930, 1300],
      "#ffdf3f",
      { lineHeight: 1, spacing: -52 },
    ],
    { side: "#0d1b73", by: 44, steps: 14 },
  );
  for (const [x, y] of [
    [262, 316],
    [376, 300],
    [704, 300],
    [818, 316],
  ] as const) {
    c.draw("Candle", box(x, y, 26, 130), "#ffffff");
    c.draw(
      "Stripes",
      times(4, (i) =>
        poly(
          [x, y + 20 + i * 30],
          [x + 26, y + 6 + i * 30],
          [x + 26, y + 18 + i * 30],
          [x, y + 32 + i * 30],
        ),
      ).flat(),
      "#ff5a8a",
    );
    c.draw("Flame", put(flame(64, 34), { x: x + 13, y: y - 4 }), "#ff8a1f");
  }
  c.write(
    "Title",
    "and still asking\nwhat’s for dinner",
    "Bricolage Grotesque",
    76,
    [56, 1090, 960],
    "#ffffff",
    { align: "left", lineHeight: 1 },
  );
  c.write(
    "When",
    "Kabir turns thirty. Saturday 8 PM, his place.",
    "Outfit",
    36,
    [58, 1260, 960],
    "#ffffff",
    { align: "left" },
  );
  return c.ops;
}

// a picture in a cut-paper frame for a status
export function photo() {
  const c = card(1080, 1080, "#ff6b4a");
  const r = dice(8);
  const drop = { x: 0, y: 12, blur: 20, color: "#6b150780" };
  c.draw("Yellow paper", "M560 0H1080V1080H420C640 860 380 640 560 420S500 120 560 0Z", "#ffd23f", {
    shadow: drop,
  });
  c.draw("Flower behind", bloom(710, 610, 372, 12, 0.1), "#fff6e0", { shadow: drop });
  c.photo("friend", [424, 324, 572, 572], CUT.round, "#3db6a8");
  c.draw(
    "Confetti",
    times(34, (i) =>
      put(i % 3 ? box(-9, -16, 18, 32) : oval(0, 0, 13), {
        x: r.from(30, 1050),
        y: r.from(20, 1060),
        turn: r.from(0, 180),
      }),
    )
      .flat()
      .filter(
        (o) => Math.hypot(o.at[0] - 710, o.at[1] - 610) > 400 && (o.at[0] > 560 || o.at[1] < 140),
      ),
    "#2b2f77",
  );
  deep(
    c,
    [
      "Title",
      "Happy\nbirthday",
      "Shrikhand",
      150,
      [50, 170, 760],
      "#ffffff",
      { align: "left", lineHeight: 0.94 },
    ],
    { side: "#8f1d0c", by: 12, steps: 6 },
  );
  c.write("Name", "Rohit bhai", "Shrikhand", 112, [50, 932, 900], "#2b2f77", { align: "left" });
  c.write("From", "From the whole Sunday team", "Outfit", 34, [54, 1004, 900], "#ffffff", {
    align: "left",
    weight: 600,
  });
  return c.ops;
}

// flowers all round a portrait, the way a family album would have it
export function hindi() {
  const c = card(1080, 1350, { colors: ["#fdeec8", "#f7cf9a"], angle: 180 });
  c.surface("paper", 0.6);
  const drop = { x: 4, y: 12, blur: 16, color: "#5a200066" };
  c.draw("Leaves", wheel(30, leaf(120, 54, 0.6), { x: 540, y: 560, r: 356 }), "#2c6b3a", {
    shadow: drop,
  });
  times(20, (i) => {
    const a = (i * Math.PI) / 10;
    c.cut("Marigold", "marigold", [540 + Math.cos(a) * 366, 560 + Math.sin(a) * 366], 142, {
      rotation: i * 53,
      shadow: drop,
    });
  });
  c.photo("elder", [240, 260, 600, 600], CUT.round, "#b3202a");
  c.write("Title", "जन्मदिन मुबारक", "Yatra One", 138, [540, 1118, 1040], "#a51d24");
  c.write("Name", "दादाजी, पूरे पचहत्तर", "Yatra One", 66, [540, 1212, 980], "#5b2410");
  c.write(
    "From",
    "आपके नाती-पोतों की ओर से",
    "Tiro Devanagari Hindi",
    42,
    [540, 1286, 900],
    "#5b2410",
  );
  return c.ops;
}

// a first birthday with the lights low
export function cupcake() {
  const c = card(1080, 1350, "#1f3a34");
  c.draw(
    "Dots of light",
    times(9, (y) => times(7, (x) => oval(90 + x * 150 + (y % 2) * 75, 90 + y * 150, 11))).flat(2),
    "#2f574e",
  );
  c.cut("Cupcake", "cupcake", [540, 790], 620, { shadow: fall("#06130fb3", 34, 50) });
  c.draw("Candle", box(530, 262, 24, 176), "#fff3d6");
  c.draw("Glow", oval(542, 220, 170), { colors: ["#ffcf6399", "#ffcf6300"], radial: true });
  c.draw("Flame", put(flame(86, 44), { x: 542, y: 262 }), "#ffb52e");
  c.write("Title", "One!", "Pacifico", 200, [60, 240, 440], "#ffc9d6", { align: "left" });
  c.write("Name", "Ira’s first birthday", "DM Serif Display", 78, [540, 1232, 980], "#fff3d6");
  c.write("When", "Sunday 14 February, 5 PM at Nani’s", "Outfit", 35, [540, 1292, 960], "#ffc9d6");
  return c.ops;
}

// a hand-painted film hoarding, starring whoever you like
export function film() {
  const c = card(1080, 1920, { colors: ["#f7a521", "#e2361f", "#5b0f2e"], angle: 180 });
  c.draw(
    "Rays",
    times(18, (i) => {
      const at = (d: number) =>
        [
          540 + 1500 * Math.cos((d * Math.PI) / 180),
          760 + 1500 * Math.sin((d * Math.PI) / 180),
        ] as const;
      return poly([540, 760], at(i * 20 - 5), at(i * 20 + 5));
    }).flat(),
    "#ffd86b4d",
  );
  c.photo("man", [90, 300, 900, 900], CUT.plain, "#00000000", {
    mask: undefined,
    asset: "/templates/people/man.webp",
  });
  c.surface("grain", 0.6);
  deep(
    c,
    ["Title", "BIRTHDAY\nBOY", "Shrikhand", 184, [540, 1250, 1060], "#ffe14d", { lineHeight: 0.9 }],
    { side: "#3a0618", by: 26, steps: 10 },
  );
  c.write(
    "Top line",
    "This Friday, one man ate the whole cake",
    "Bebas Neue",
    62,
    [540, 150, 980],
    "#3a0618",
  );
  c.write("Hindi", "केक खाऊंगा, पार्टी दूंगा", "Rozha One", 76, [540, 1590, 980], "#ffffff");
  c.write(
    "Cast",
    "Starring Vicky. With Mummy, Papa and the neighbours’ dog.",
    "Outfit",
    33,
    [540, 1690, 960],
    "#ffd9a8",
  );
  c.write("When", "HOUSE FULL FROM 8 PM", "Bebas Neue", 84, [540, 1810, 980], "#ffe14d");
  return c.ops;
}

// gold on black, hardly anything else
export function luxe() {
  const c = card(1080, 1350, { colors: ["#1a1a1c", "#050506"], radial: true });
  c.surface("grain", 0.5);
  const gold = { colors: ["#a87422", "#f0d488", "#c08f35", "#8f5f17"], angle: 135 };
  c.draw(
    "Arches",
    times(4, (i) => {
      const [w, t] = [360 - i * 34, 190 + i * 34];
      const line = (k: number) =>
        [
          `M${540 - w + k} 1160`,
          `V${t + w}`,
          `A${w - k} ${w - k} 0 0 1 ${540 + w - k} ${t + w}`,
          "V1160",
        ].join("");
      return line(0);
    }).join(""),
    null,
    { stroke: { color: "#d8ac58", width: 2.5 } },
  );
  const r = dice(21);
  c.draw(
    "Gold leaf",
    times(90, () => {
      const t = r.next();
      return put(leaf(r.from(6, 22), r.from(4, 12), 0.4), {
        x: 540 + (r.next() - 0.5) * 900,
        y: 1350 - t * t * 360,
        turn: r.from(0, 360),
      });
    }).flat(),
    gold,
  );
  c.write("Small line", "An evening for", "Cormorant Garamond", 50, [540, 520, 500], "#f0d9a6", {
    italic: true,
  });
  c.write("Name", "Anjali", "Playfair Display", 158, [540, 680, 560], "#f0d488");
  c.write("Age", "at fifty", "Cormorant Garamond", 64, [540, 764, 500], "#f0d9a6", {
    italic: true,
  });
  c.write(
    "When",
    "Saturday 20 March\nDinner at eight",
    "Cormorant Garamond",
    42,
    [540, 900, 460],
    "#f0d9a6",
    { lineHeight: 1.3 },
  );
  c.write(
    "Where",
    "The Courtyard, Lodhi Road",
    "Cormorant Garamond",
    38,
    [540, 1046, 460],
    "#f0d9a6",
  );
  return c.ops;
}
