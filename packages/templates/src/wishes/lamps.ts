import { times } from "@arture/assets/pen";
import { card } from "../festive/card";

const SERIF = "Cormorant Garamond";

// one lamp held in two hands, and very little said
export function hands() {
  const c = card(1080, 1350, "#070514");
  c.scene("Photo", "diya-hands", [0, 0, 1080, 1350], [0.5, 0.62, 1]);
  c.draw("Shade", "M0 0H1080V1350H0Z", {
    colors: ["#070514cc", "#07051400", "#07051400", "#070514e6"],
    angle: 180,
  });
  c.write("Small line", "DIWALI 2027", "Outfit", 24, [540, 110, 700], "#f6dcb4", { spacing: 7 });
  c.write("Title", "Carry a little\nlight home", SERIF, 124, [540, 262, 960], "#fff4df", {
    lineHeight: 0.94,
  });
  c.write("Hindi", "शुभ दीपावली", "Tiro Devanagari Hindi", 58, [540, 1216, 800], "#ffd58a");
  c.write("From", "From all of us at the Mehta home", "Outfit", 26, [540, 1278, 800], "#f6dcb4");
  return c.ops;
}

// a magazine page: the photo bleeds off three sides, the type keeps to the margin
export function tray() {
  const c = card(1080, 1350, "#f6efe4");
  c.scene("Photo", "diya-tray", [0, 470, 1080, 880], [0.36, 0.6, 1]);
  c.write("Title", "शुभ\nदीपावली", "Yatra One", 168, [60, 200, 800], "#8d1435", {
    ...{ align: "left", lineHeight: 1.24 },
  });
  c.write("Issue", "The festival of lights", SERIF, 40, [1020, 112, 420], "#4a1a28", {
    align: "right",
  });
  c.write(
    "Note",
    "Five days of sweets, guests and lamps in every window.",
    "Outfit",
    26,
    [1020, 168, 340],
    "#6d4650",
    { align: "right", lineHeight: 1.4 },
  );
  return c.ops;
}

// a sweet shop's post: the bowl runs off the corner, the offer is a tag
export function mithai() {
  const c = card(1080, 1080, "#f4b51e");
  c.scene("Photo", "jalebi", [430, 0, 650, 1080], [0.42, 0.7, 1.05]);
  c.draw("Cream side", "M0 0H510C590 190 440 330 500 540S580 860 470 1080H0Z", "#fff3d8");
  c.write("Title", "Diwali\nmithai\nboxes", "Abril Fatface", 128, [56, 250, 460], "#a51d2d", {
    ...{ align: "left", lineHeight: 0.94 },
  });
  c.write(
    "What is inside",
    "Imarti, laddu and kaju katli,\npacked fresh each morning",
    "Outfit",
    27,
    [60, 610, 400],
    "#5b2a1c",
    { align: "left", lineHeight: 1.4 },
  );
  c.draw("Price tag", "M60 712H360L400 766L360 820H60Z", "#a51d2d");
  c.write("Price", "From ₹450", "Outfit", 46, [214, 782, 290], "#fff3d8", { weight: 700 });
  c.write("Shop", "Gokul Sweets", "Abril Fatface", 42, [60, 960, 380], "#a51d2d", {
    align: "left",
  });
  c.write("Order", "Order by 24 October\n98200 00000", "Outfit", 24, [60, 1000, 380], "#5b2a1c", {
    ...{ align: "left", lineHeight: 1.35 },
  });
  return c.ops;
}

// marigolds thrown down round a card on dark cloth
export function petals() {
  const c = card(1080, 1080, "#0c3b2e");
  c.surface("paper", 0.55);
  const at = [
    [60, 90, 330],
    [330, 20, 230],
    [1010, 110, 360],
    [780, 20, 210],
    [30, 430, 220],
    [1060, 470, 240],
    [70, 960, 380],
    [360, 1060, 250],
    [1010, 950, 340],
    [740, 1060, 230],
  ] as const;
  const shadow = { x: 10, y: 18, blur: 26, color: "#00140c99" };
  at.forEach(([x, y, size], i) => {
    c.cut("Marigold", "marigold", [x, y], size, { rotation: i * 47, shadow });
  });
  c.draw("Card", "M190 250H890V830H190Z", "#fbf3e2", {
    shadow: { x: 0, y: 24, blur: 50, color: "#00140c80" },
  });
  c.draw("Thin line", "M214 274H866V806H214Z", null, { stroke: { color: "#b8862f", width: 2 } });
  c.write("Hindi", "शुभ दीपावली", "Amita", 92, [540, 448, 620], "#a3241f");
  c.write(
    "Wish",
    "Wishing you a home full of\nlight, laughter and sweets",
    SERIF,
    42,
    [540, 570, 600],
    "#3b2a1c",
    {
      lineHeight: 1.2,
    },
  );
  c.draw(
    "Dots",
    times(3, (i) => `M${522 + i * 18} 668a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z`).join(""),
    "#b8862f",
  );
  c.write("From", "The Deshmukh family", SERIF, 36, [540, 740, 600], "#a3241f", { italic: true });
  return c.ops;
}
