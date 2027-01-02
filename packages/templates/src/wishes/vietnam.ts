import {
  bloom,
  blossoms,
  goat,
  leafHat,
  lotus,
  rays,
  squareCake,
  star,
  starLantern,
} from "@arture/assets/festive";
import { box, hole, oval, soft, times } from "@arture/assets/pen";
import { card } from "../festive/card";
import { specks } from "./parts";

const [RED, GOLD, CREAM] = ["#cf1f1a", "#ffc93c", "#fff5df"];
const PEACH = ["#5a2a1e", "#f7799a", "#c8213f", "#ffd1dc"];
const APRICOT = ["#5a3a1e", "#ffc62e", "#c9640f", "#fff0b0"];

// peach blossom for the first morning
export function peach() {
  const c = card(1080, 1350, "#fdeee6");
  c.draw("Sun", oval(740, 470, 230), RED);
  c.art("Peach branch", blossoms(PEACH), { x: -60, y: 20, size: 0.9 });
  c.write("Title", "Chúc Mừng\nNăm Mới", "Playfair Display", 176, [540, 1010, 1040], RED, {
    italic: true,
    lineHeight: 1.02,
  });
  c.write("Wish", "An khang thịnh vượng", "Lora", 58, [540, 1284, 900], "#7a2a22");
  return c.ops;
}

// yellow apricot on red, for the south
export function apricot() {
  const c = card(1080, 1920, { colors: ["#b3130f", "#d9281c"], angle: 180 });
  c.draw(
    "Coins",
    times(9, (i) =>
      times(16, (j) => [
        ...oval(60 + i * 120, 60 + j * 120, 46),
        ...hole(oval(60 + i * 120, 60 + j * 120, 42)),
      ]).flat(),
    ).flat(),
    "#ffffff12",
  );
  c.art("Apricot branch", blossoms(APRICOT), { x: -120, y: -40, size: 1.02 });
  c.art("Apricot below", blossoms(APRICOT), { x: 1180, y: 2130, size: 0.66, turn: 180 });
  c.write("Title", "TẾT", "Anton", 520, [540, 1250, 1040], GOLD);
  c.write("Wish", "Xuân an lành\nTết sum vầy", "Dancing Script", 112, [540, 1420, 1000], CREAM, {
    lineHeight: 1.05,
  });
  return c.ops;
}

// the goat of the year, in type
export function goatYear() {
  const c = card(1080, 1080, GOLD);
  c.draw("Beams", rays(24, 1100, 540, 560), "#ffd561");
  c.art("Goat", goat([CREAM, "#c98512", RED]), { x: 250, y: 270, size: 0.56 });
  c.write("Title", "XUÂN ĐINH MÙI", "Anton", 158, [540, 230, 1040], RED);
  c.write("Year", "2027", "Anton", 240, [540, 1000, 900], RED, { spacing: 20 });
  return c.ops;
}

// square cakes on a red cloth
export function cakes() {
  const c = card(1080, 1350, "#f4e5c5");
  c.draw("Cloth", soft(-60, 620, 1200, 900, 40), RED);
  c.draw("Cloth line", box(0, 660, 1080, 8), GOLD);
  c.art("Left cake", squareCake(), { x: 110, y: 330, size: 0.56, turn: -5 });
  c.art("Right cake", squareCake(["#4f9a3b", "#37802f", "#ffe9b5"]), {
    x: 540,
    y: 380,
    size: 0.52,
    turn: 7,
  });
  c.draw(
    "Plums",
    [
      [500, 820],
      [560, 850],
      [620, 815],
      [450, 850],
    ].flatMap(([x, y]) => bloom(x!, y!, 30, 5, 0.3)),
    GOLD,
  );
  c.write("Small line", "GÓI TRỌN YÊU THƯƠNG", "Space Grotesk", 42, [540, 230, 980], "#7a2a22", {
    spacing: 7,
  });
  c.write("Title", "Tết Đoàn Viên", "Playfair Display", 146, [540, 1060, 1040], CREAM);
  c.write("Wish", "Chúc cả nhà một năm mới bình an", "Lora", 50, [540, 1176, 980], GOLD);
  return c.ops;
}

// star lanterns under the mid-autumn moon
export function trungThu() {
  const c = card(1080, 1350, { colors: ["#101d4a", "#2b3f86", "#7466b0"], angle: 180 });
  c.draw("Stars", specks([0, 0, 1080, 800], 80, 4, 29), "#ffe9b5");
  c.draw("Moon", oval(540, 480, 330), "#ffe9a8");
  c.draw(
    "Moon marks",
    [...oval(420, 380, 46), ...oval(660, 560, 62), ...oval(600, 330, 28)],
    "#f7d987",
  );
  c.art("Star lantern", starLantern(), { x: 266, y: 120, size: 0.62 });
  c.art("Small lantern", starLantern(["#2f9e7a", GOLD, "#d7261e"]), {
    x: 40,
    y: 560,
    size: 0.3,
    turn: -8,
  });
  c.art("Lantern on the right", starLantern(["#f2719a", GOLD, "#2f9e7a"]), {
    x: 780,
    y: 540,
    size: 0.3,
    turn: 8,
  });
  c.write("Title", "Vui Tết\nTrung Thu", "Pacifico", 150, [540, 1110, 1040], "#ffffff", {
    lineHeight: 1.1,
  });
  return c.ops;
}

// a hat and a lotus, for the women of the house
export function women() {
  const c = card(1080, 1080, "#ffe1e6");
  c.draw("Round", oval(540, 380, 320), "#f2719a");
  c.art("Lotus", lotus(["#b3245c", "#f2719a", "#ffe1e6"]), { x: 215, y: 330, size: 0.65 });
  c.art("Leaf hat", leafHat(), { x: 250, y: 130, size: 0.58 });
  c.write("Title", "20.10", "Anton", 180, [540, 952, 800], "#a51c4d", { spacing: 8 });
  c.write(
    "Wish",
    "Chúc mừng Ngày Phụ nữ Việt Nam",
    "Playfair Display",
    52,
    [540, 1028, 1000],
    "#7a1a3c",
  );
  return c.ops;
}

// one star and a date
export function nationalDay() {
  const c = card(1080, 1350, "#da251d");
  c.draw("Beams", rays(40, 1500, 540, 560), "#e3382c");
  c.draw("Star", star(540, 540, 330, 5, 0.382), "#ffdf1f");
  c.write("Date", "2.9", "Anton", 300, [540, 1130, 800], "#ffffff");
  c.write("Title", "Mừng Quốc khánh", "Playfair Display", 104, [540, 1260, 1000], "#ffdf1f");
  return c.ops;
}
