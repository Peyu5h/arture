import { card } from "../festive/card";

const SERIF = "Cormorant Garamond";

// one lamp held in two hands, and very little said
export function hands() {
  const c = card(1080, 1350, "#070514");
  c.scene("Photo", "diya-hands", [0, 0, 1080, 1350], [0.5, 0.62, 1]);
  c.draw("Shade", "M0 0H1080V1350H0Z", {
    ...{ colors: ["#070514d9", "#07051400", "#07051400", "#070514f2"], angle: 180 },
  });
  const light = (r: number, color: string) => ({ x: 0, y: 0, blur: r, color });
  c.write("Title", "शुभ दीपावली", "Yatra One", 196, [540, 300, 1070], "#ffdf9e", {
    ...{ lineHeight: 1, shadow: [light(60, "#ff8a2a99")] },
  });
  c.write("Wish", "एक दीया आपके नाम का भी", "Yatra One", 58, [540, 1180, 960], "#ffdf9e");
  c.write("From", "मेहता परिवार, सूरत", "Tiro Devanagari Hindi", 38, [540, 1262, 900], "#e29a55");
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
  c.write("Order", "Order a week ahead\nYour number", "Outfit", 24, [60, 1000, 380], "#5b2a1c", {
    ...{ align: "left", lineHeight: 1.35 },
  });
  return c.ops;
}
