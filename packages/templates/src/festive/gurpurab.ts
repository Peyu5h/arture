import { poly } from "@arture/assets/pen";
import { card } from "./card";
import { beads, border, GOLD, petal, wheel } from "./ornament";

const [CREAM, BRASS] = ["#fff4d6", "#f6c765"];
const c = card(1240, 1754, "#0a1526");
c.picture("Photo", "/templates/gurpurab.webp", [0, 0, 1240, 1754]);
c.draw("Shade", poly([0, 1160], [1240, 1160], [1240, 1754], [0, 1754]), {
  colors: ["#0a152600", "#0a1526d9", "#0a1526"],
  angle: 180,
});
c.group("Frame", () => {
  c.draw("Outer line", border(1240, 1754, 44, 62), null, { stroke: { color: GOLD, width: 5 } });
  c.draw("Inner line", border(1240, 1754, 62, 56), null, {
    stroke: { color: "#f6c76599", width: 2 },
  });
});
c.group("Ik onkar", () => {
  c.draw("Petals", wheel(24, petal(26, 13, 0.6), { x: 620, y: 208, r: 82 }), BRASS);
  c.draw("Pearls", beads(24, 114, 3.6, 620, 208, 7.5), CREAM);
  c.write("Sign", "ੴ", "Tiro Gurmukhi", 92, [620, 238, 200], BRASS);
});
const TEXT = "Tiro Gurmukhi";
c.write("Title", "ਗੁਰਪੁਰਬ", "Baloo Paaji 2", 176, [620, 470, 1080], CREAM);
c.write("Welcome", "ਲੱਖ ਲੱਖ ਵਧਾਈਆਂ", TEXT, 60, [620, 572, 1000], BRASS);
c.group("Date and time", () => {
  c.draw("Dividers", "M428 1368V1462M812 1368V1462", null, {
    stroke: { color: "#f6c76599", width: 2.4 },
  });
  c.write("Day", "ਮੰਗਲਵਾਰ\n24 ਨਵੰਬਰ", TEXT, 44, [256, 1400, 330], CREAM);
  c.write("Main time", "ਕੀਰਤਨ\nਸਵੇਰੇ 6 ਵਜੇ", TEXT, 44, [620, 1400, 360], CREAM);
  c.write("Second time", "ਲੰਗਰ\nਦੁਪਹਿਰ 12 ਵਜੇ", TEXT, 44, [984, 1400, 330], CREAM);
});
c.write("Address", "ਗੁਰਦੁਆਰਾ ਸਿੰਘ ਸਭਾ, ਮਾਡਲ ਟਾਊਨ, ਲੁਧਿਆਣਾ 141002", TEXT, 42, [620, 1580, 1060], BRASS);

export default c.ops;
