import { type Ink, oval, poly, put, times } from "@arture/assets/pen";
import { card } from "./card";
import { beads, frill, petal, wheel } from "./ornament";

const [WHITE, RED, DEEP, GOLD] = ["#fff8ea", "#c4122b", "#6b0716", "#f0b545"];
const c = card(1240, 1754, { colors: ["#b30f26", "#7d0a1b"], angle: 180 });
const at = { x: 620, y: 640 };

// alpona: white rice paste drawn on the floor
c.group("Alpona", () => {
  c.draw("Leaves outside", wheel(32, petal(150, 78, 0.7), { ...at, r: 560 }), "#ffffff1f");
  c.draw("Ring", frill(48, 528, at.x, at.y), WHITE);
  c.draw("Red ring", oval(at.x, at.y, 520), RED);
  c.draw("Dots", beads(72, 500, 7, at.x, at.y), WHITE);
  c.draw("Petals", wheel(24, petal(150, 112, 0.6), { ...at, r: 330 }), WHITE);
  c.draw("Petal hearts", wheel(24, petal(112, 70, 0.6), { ...at, r: 338 }), DEEP);
  c.draw("Petal seeds", wheel(24, petal(66, 26, 0.5), { ...at, r: 346 }), GOLD);
  c.draw("Heart", oval(at.x, at.y, 336), DEEP);
});

c.picture("Picture", "/templates/durga.webp", [188, 92, 864, 1152]);

// the red and white border of a sari
c.group("Border", () => {
  const wave = (y: number, r: number): Ink => [
    ...times(Math.round(1240 / (r * 2)), (i) => oval(r + i * 2 * r, y, r)).flat(),
    ...poly([0, y], [1240, y], [1240, 1754], [0, 1754]),
  ];
  c.draw("Gold thread", wave(1132, 31), GOLD);
  c.draw("White cloth", wave(1144, 31), WHITE);
  c.draw("Red band", poly([0, 1656], [1240, 1656], [1240, 1754], [0, 1754]), RED);
  c.draw("Thin line", poly([0, 1634], [1240, 1634], [1240, 1643], [0, 1643]), RED);
  const leaf = petal(44, 22, 0.6);
  const fish = times(20, (i) => [
    ...put(leaf, { x: 31 + i * 62, y: 1727, turn: 0 }),
    ...put(leaf, { x: 31 + i * 62, y: 1727, turn: -58, size: 0.72 }),
    ...put(leaf, { x: 31 + i * 62, y: 1727, turn: 58, size: 0.72 }),
  ]).flat();
  c.draw("Leaves on the band", fish, WHITE);
  c.draw("Conch dots", times(20, (i) => oval(31 + i * 62, 1144, 6)).flat(), RED);
});

const TEXT = "Tiro Bangla";
c.write("Title", "শারদীয় দুর্গোৎসব", "Galada", 142, [620, 1310, 1120], RED);
c.write("Welcome", "মায়ের আগমনে আপনাদের সবাইকে সাদর আমন্ত্রণ", TEXT, 42, [620, 1386, 1080], DEEP);
c.group("Date and time", () => {
  c.draw("Dividers", "M428 1436V1536M812 1436V1536", null, {
    stroke: { color: "#c4122b80", width: 2.4 },
  });
  c.write("Day", "মহাষ্টমী\n৭ অক্টোবর", TEXT, 42, [250, 1472, 340], DEEP);
  c.write("Main time", "অঞ্জলি\nসকাল ৯টা", TEXT, 42, [620, 1472, 370], DEEP);
  c.write("Second time", "ভোগ\nদুপুর ১টা", TEXT, 42, [990, 1472, 340], DEEP);
});
c.write(
  "Address",
  "২৪, শরৎ পার্ক সর্বজনীন, লেক গার্ডেন্স, কলকাতা ৭০০০৪৫",
  TEXT,
  38,
  [620, 1602, 1120],
  DEEP,
);

export default c.ops;
