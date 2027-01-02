import { type Ink, put } from "../pen.ts";
import type { Art } from "../types.ts";
import { banana, lotus, strings, toran } from "./flowers.ts";
import { cane, gudi, pongal, sheaf } from "./harvest.ts";
import { palms, sadya, snakeBoat } from "./kerala.ts";
import { feather, flute, matki } from "./krishna.ts";
import { diya, fire, lampRow, lantern, samai, sparkler } from "./lamps.ts";
import type { Paint } from "./leaf.ts";
import { crescent, dates, fanous, mosque } from "./moon.ts";
import { balloons, brush, dove, gate, ribbon } from "./nation.ts";
import { bonfire, dandiya, dhol, gulal, handprint, kite, pichkari, splash, spool } from "./play.ts";
import { kolam, petals, pookalam, star } from "./rangoli.ts";
import { bell, bowArrow, modaks, rakhi, trishul } from "./rites.ts";
import { conch, kalash } from "./sacred.ts";
import { bauble, bells, flake, paperStar, tree } from "./winter.ts";

// a drawing on a page of its own size, a little air round it
function piece(name: string, tags: string, use: Art["use"], paint: Paint, air = 12): Art {
  let [x, y, right, foot] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { at, to } of paint.flatMap(([, ink]) => ink))
    for (const [px, py] of [at, ...to.map((c) => c[2])]) {
      [x, y] = [Math.min(x, px), Math.min(y, py)];
      [right, foot] = [Math.max(right, px), Math.max(foot, py)];
    }
  const by = { x: air - x, y: air - y };
  const moved = paint.map(([fill, ink]): [string, Ink] => [fill, put(ink, by)]);
  const [w, h] = [Math.ceil(right - x + 2 * air), Math.ceil(foot - y + 2 * air)];
  return { name, tags, use, w, h, paint: moved };
}

const spot = (name: string, tags: string, paint: Paint) =>
  piece(name, tags, "spot illustration", paint);
const garland = (name: string, tags: string, paint: Paint) =>
  piece(name, tags, "border or garland", paint);

// what festivals are drawn with, in their own colours. the words are the ones people type,
// english and the common indian names
export const FESTIVE: Art[] = [
  spot("clay oil lamp", "diya deepak diwali deepavali light flame festival", diya()),
  spot("brass standing lamp", "samai vilakku nilavilakku diwali puja light temple", samai()),
  spot("paper sky lantern", "akash kandil diwali lantern hanging light", lantern()),
  spot("sparkler", "fuljhadi phuljhadi diwali cracker firework spark night", sparkler()),
  spot("festival fire", "flame agni holika lohri burning warm", fire(600)),
  spot("bonfire", "lohri holika camp fire wood night flame", bonfire()),
  garland("row of oil lamps", "diya deepak diwali lights border festival", lampRow()),
  garland(
    "marigold toran",
    "garland genda phool door bandhanwar wedding puja diwali",
    toran(1250, 3),
  ),
  garland(
    "marigold strings",
    "garland genda phool curtain wedding haldi flowers",
    strings(6, 170, (i) => 4 + ((i * 5) % 4)),
  ),
  spot("lotus flower", "kamal padma puja lakshmi spa calm flower", lotus()),
  spot("banana tree", "kela kele puja wedding doorway leaves south", banana()),
  spot("petal rangoli", "rangoli alpona diwali floor pattern mandala", petals()),
  spot("star rangoli", "rangoli diwali floor pattern mandala geometric", star()),
  spot("line kolam", "kolam muggu rangoli pongal dots line pattern", kolam(["#8c1230", "#f0a020"])),
  spot("flower carpet", "pookalam onam rangoli flowers kerala athapookalam", pookalam()),
  spot("sacred pot", "kalash kalasham puja coconut mango leaves wedding griha pravesh", kalash()),
  spot("conch shell", "shankh shankha puja temple vishnu sound", conch()),
  spot("temple bell", "ghanti ghanta mandir puja brass sound", bell()),
  spot("peacock feather", "mor pankh krishna janmashtami blue green", feather()),
  spot("bamboo flute", "bansuri krishna janmashtami music tassel", flute()),
  spot("pot of butter", "matki dahi handi krishna janmashtami govinda clay", matki()),
  spot(
    "trident with drum",
    "trishul damru shiva mahadev shivaratri",
    trishul(["#e0a33a", "#8a5414"]),
  ),
  spot("bow and arrow", "dhanush ram navami dussehra vijayadashami archery", bowArrow()),
  spot("rakhi thread", "raksha bandhan brother sister wrist band", rakhi()),
  spot("plate of modak", "sweets ganesh chaturthi ganpati prasad laddu", modaks()),
  spot("sun kite", "patang makar sankranti uttarayan sky paper", kite(undefined, "sun")),
  spot(
    "owl eye kite",
    "patang makar sankranti uttarayan sky paper",
    kite(["#1f5fd0", "#ffd23f", "#ffffff", "#0f172a"], "eye"),
  ),
  spot(
    "cross kite",
    "patang makar sankranti uttarayan sky paper",
    kite(["#e84a8a", "#ffc94a", "#ffffff", "#5a2a82"], "cross"),
  ),
  spot(
    "striped kite",
    "patang makar sankranti uttarayan sky paper",
    kite(["#18977f", "#ffb627", "#fff3d6", "#c8213f"], "stripe"),
  ),
  spot("kite spool", "firki charkhi manjha thread makar sankranti uttarayan", spool()),
  spot("bowl of colour powder", "gulal holi abir pink heap", gulal()),
  spot("water gun", "pichkari holi colour spray play", pichkari()),
  spot("hand print", "holi palm colour paint hand", handprint()),
  spot("powder splash", "holi gulal burst colour paint splatter", [
    ["#ec1e79", splash(0, 0, 300, 3)],
  ]),
  spot("dhol drum", "dholak bhangra baisakhi lohri bihu wedding music", dhol()),
  spot("dandiya sticks", "garba navratri raas gujarati dance", dandiya()),
  spot("boiling rice pot", "pongal harvest tamil clay sugarcane", pongal()),
  spot("sugarcane", "ganna pongal chhath lohri harvest plant", cane()),
  spot("sheaf of wheat", "baisakhi vaisakhi harvest grain gehu farm", sheaf()),
  spot("gudi", "gudhi padwa marathi new year flag pole", gudi()),
  spot("snake boat", "vallam kali onam kerala race rowing", snakeBoat()),
  spot("banana leaf feast", "onam sadya sadhya meal lunch kerala thali", sadya()),
  spot("palm trees", "coconut beach kerala tropical summer", palms()),
  spot("crescent moon", "chand eid ramadan night islamic", [["#f2c14e", crescent()]]),
  spot("ramadan lantern", "fanous eid ramzan light islamic arabic", fanous()),
  spot("mosque skyline", "masjid eid ramadan dome minaret islamic", mosque()),
  spot("bowl of dates", "khajoor ramadan iftar fruit eid", dates()),
  garland("tricolour ribbon", "tiranga india republic independence day flag wave", ribbon()),
  spot("tricolour brush strokes", "tiranga india republic independence day paint", brush()),
  spot("tricolour balloons", "tiranga india republic independence day party", balloons()),
  spot("dove with olive branch", "peace bird white kabutar freedom", dove("#ffffff", "#c9d6e6")),
  spot("stone gate", "india gate delhi monument republic arch", gate()),
  spot("christmas tree", "xmas fir pine baubles star winter", tree()),
  spot("christmas bauble", "xmas glass ball ornament hanging", bauble()),
  spot("christmas bells", "xmas jingle holly leaves berries gold", bells()),
  spot("paper star lantern", "xmas christmas hanging kerala goa light", paperStar()),
  spot("snowflake", "winter christmas snow ice cold", [["#8fc3e0", flake(0, 0, 300)]]),
];
