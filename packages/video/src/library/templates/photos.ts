import type { Asset } from "../../model/schema";
import { BUILT_IN } from "../sounds";

// sample pictures from pexels.com: size, bytes, the photo's number there and who took it
const PHOTOS = {
  boardwalk: [900, 1600, 42902, 12490148, "Jaxon Matthew Willis"],
  shore: [900, 1600, 54714, 28936785, "Jakub Krystkiewicz"],
  boards: [900, 1600, 79682, 2570906, "Alexa Fernando"],
  picnic: [900, 1600, 74602, 33731142, "Hilal Diken"],
  pier: [900, 1600, 62930, 11124144, "ZUMRAD NORMATOVA"],
  plants: [900, 1600, 53724, 7245621, "Olga Lioncat"],
  window: [900, 1600, 35948, 9541230, "Natan Karnushin"],
  watering: [900, 1600, 106458, 5529603, "Zen Chung"],
  roots: [900, 1600, 64520, 4751965, "kaboompics"],
  beams: [900, 1600, 38242, 35777526, "Noland Live"],
  stage: [900, 1600, 56120, 38780318, "Vizi Kata"],
  crowd: [900, 1600, 47928, 35777523, "Noland Live"],
  headphones: [1600, 900, 7272, 3394666, "Sound On"],
  side: [1600, 900, 8228, 3394665, "Sound On"],
  case: [1600, 900, 35446, 3394656, "Sound On"],
  books: [1600, 900, 13008, 3394659, "Sound On"],
  fjord: [1600, 900, 36734, 924306, "Monika Ludvigsen"],
  boats: [1600, 900, 128952, 15891798, "Ulle Haddock"],
  cabins: [1600, 900, 133176, 30694502, "Francesco Ungaro"],
  mug: [1600, 900, 42792, 6606317, "KATRIN  BOLOVTSOVA"],
  tent: [1600, 900, 50910, 9043496, "Alexandre Boucher"],
  aurora: [1600, 900, 38412, 6663553, "stein egil liland"],
  forest: [1200, 1200, 23024, 6103064, "Carsten Ruthemann"],
  "kitchen-before": [1080, 1350, 18120, 35443238, "Shivara Studios"],
  kitchen: [1080, 1350, 31238, 35443238, "Shivara Studios"],
  lens: [1080, 1350, 27074, 41302050, "Taiye Salawu"],
} as const;
export type PhotoName = keyof typeof PHOTOS;

export function photoAsset(name: PhotoName): Asset {
  const [w, h, bytes, id, by] = PHOTOS[name];
  return {
    id: `${BUILT_IN}videos/${name}.webp`,
    type: "asset",
    kind: "image",
    name: `Sample, ${name.replace("-", " ")}`,
    mime: "image/webp",
    bytes,
    seconds: 0,
    w,
    h,
    sound: false,
    addedAt: 0,
    credit: { name: by, url: `https://www.pexels.com/photo/${id}/`, from: "Pexels" },
  };
}
