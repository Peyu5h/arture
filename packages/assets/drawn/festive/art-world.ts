import type { Art } from "../types.ts";
import { elephant, krathong, leafHat, squareCake, starLantern } from "./asia.ts";
import { cactus, carnivalMask, cutPaper, sugarSkull } from "./fiesta.ts";
import { garlandDog, prayerFlags, snowMountain, tikaPlate } from "./himalaya.ts";
import { daruma, koi, luckyPouch, paperFan } from "./luck.ts";
import { blossoms, crackers, goat, ingot, luckyCloud, redLantern } from "./lunar.ts";
import { garland, spot } from "./piece.ts";
import { dragonBoat, mooncake, riceParcel } from "./river.ts";
import {
  clover,
  egg,
  ghost,
  heart,
  mapleLeaf,
  menorah,
  pumpkin,
  rabbit,
  ribbonBow,
} from "./seasons.ts";
import { blueBead, fishBowl, hyacinth, tulips } from "./west.ts";
import { hennaHand, ketupat, minar, truckFlower, vesakLantern, waterLily } from "./world.ts";

// what the festivals of other countries are drawn with
export const FESTIVE_WORLD: Art[] = [
  spot("red paper lantern", "chinese new year spring festival lunar denglong light", redLantern()),
  spot("curling cloud", "chinese lucky cloud xiangyun sky swirl", luckyCloud()),
  spot(
    "blossom branch",
    "peach plum cherry sakura spring tet chinese new year flowers",
    blossoms(),
  ),
  spot("goat", "sheep ram zodiac year of the goat bakra eid chinese new year", goat()),
  spot("string of firecrackers", "chinese new year ladi patakha diwali cracker red", crackers()),
  spot("gold ingot", "yuanbao chinese new year money wealth fortune sona", ingot()),
  spot("moon cake", "mid autumn festival zhongqiu trung thu sweet pastry", mooncake()),
  spot("dragon boat", "duanwu race rowing river chinese festival", dragonBoat()),
  spot("rice parcel", "zongzi dragon boat duanwu leaf food dumpling", riceParcel()),
  spot("star lantern", "trung thu den ong sao vietnam parol mid autumn christmas", starLantern()),
  spot("leaf hat", "non la vietnam conical straw farmer", leafHat()),
  spot("square rice cake", "banh chung tet vietnam leaf food gift", squareCake()),
  spot("snow mountain", "himalaya everest nepal peak pahad trek ice", snowMountain()),
  garland("prayer flags", "lungta nepal tibet himalaya ladakh bunting buddhist", prayerFlags()),
  spot("tika plate", "dashain jamara nepal thali puja barley blessing", tikaPlate()),
  spot("dog with a garland", "kukur tihar nepal kutta pet marigold puppy", garlandDog()),
  spot("flower boat with candles", "krathong loy krathong thailand lotus river", krathong()),
  spot("elephant", "hathi haathi songkran thailand procession animal", elephant()),
  spot("tall minaret", "minar e pakistan lahore tower monument 14 august", minar()),
  spot("truck art flower", "phool pattern pakistan truck painted folk", truckFlower()),
  spot(
    "hand with henna",
    "mehndi mehendi chaand raat eid wedding bridal karwa chauth",
    hennaHand(),
  ),
  spot("water lily", "nil manel lotus kamal pond flower sri lanka", waterLily()),
  spot("vesak lantern", "buddha purnima vesak kuduwa sri lanka paper light", vesakLantern()),
  spot("woven rice cake", "ketupat hari raya lebaran idul fitri eid malaysia indonesia", ketupat()),
  spot("folding paper fan", "sensu japan china pankha summer", paperFan()),
  spot("daruma doll", "japan luck new year wish dharma", daruma()),
  spot("luck pouch", "bokjumeoni korea seollal new year bag potli", luckyPouch()),
  spot("carp streamer", "koinobori koi fish flag japan children day machli", koi()),
  spot("goldfish bowl", "nowruz haft sin fish aquarium machli pet", fishBowl()),
  spot("hyacinth in a pot", "nowruz sonbol spring flower plant", hyacinth()),
  spot("tulips", "spring flowers bunch mothers day nowruz phool", tulips()),
  spot("blue glass bead", "nazar evil eye turkey boncuk charm buri nazar", blueBead()),
  spot("sugar skull", "calavera dia de muertos day of the dead mexico", sugarSkull()),
  garland("cut paper bunting", "papel picado mexico fiesta party banner", cutPaper()),
  spot("cactus", "mexico desert plant succulent green", cactus()),
  spot("carnival mask", "carnaval brazil venice mardi gras feathers party", carnivalMask()),
  spot("carved pumpkin", "halloween jack o lantern kaddu october", pumpkin()),
  spot("ghost", "halloween bhoot boo spooky cute october", ghost()),
  spot("red heart", "love valentine dil pyar anniversary wedding", [
    ["#d7263d", heart(300, 300, 300)],
  ]),
  spot("four leaf clover", "shamrock lucky st patrick ireland green", clover()),
  spot("painted egg", "easter egg anda spring pattern", egg()),
  spot("rabbit", "easter bunny khargosh moon rabbit cute animal", rabbit()),
  spot("menorah", "hanukkiah hanukkah chanukah candles jewish light", menorah()),
  spot("maple leaf", "autumn fall thanksgiving canada patta", mapleLeaf()),
  spot("ribbon bow", "gift present birthday tohfa satin", ribbonBow()),
];
