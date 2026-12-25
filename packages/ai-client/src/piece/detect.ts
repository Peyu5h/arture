import type { PieceKind } from "./kinds";

const NOUN = String.raw`(?:poster|flyer|flier|leaflet|handbill|pamphlet|banner|post|story|ad|advert\w*|card|announcement|sign|graphic)s?`;
const re = (s: string) => new RegExp(String.raw`\b(?:${s})\b`, "i");
const EVENT = re(
  "events?|concert|gig|band|dj|party|parties|fair|festival|class|classes|workshop|market|exhibition|session|screening|night|evening|tournament|match|race|meetup|conference|talks?|lectures?|retreat|camp|open day|open mic|quiz|picnic|fundraiser|recital|tasting|(?:talent|fashion|art|dog|flower) show|(?:bake|yard|garage|jumble|book) sale",
);
const SELLS = re(
  "sales?|offers?|discounts?|\\d+ ?(?:%|percent) off|buy one|half price|(?:grand )?opening(?! night)|repairs?",
);
const SHOP = re(
  "shop|store|stall|bakery|caf[eé]|restaurant|bar|salon|barber\\w*|clinic|dentist|gym|cleaning|cleaner|plumb\\w*|tutor\\w*|services?|florist|laundry|garage",
);
// a picture or a thought, whatever it hangs on
const ABSTRACT = re(
  "quote|pattern|wallpaper|abstract|art print|illustration|logo|icon|travel poster|movie poster|greeting card|thank you|motivational|typographic",
);
const noun = re(NOUN);

// what somebody asks for, when it is one of these
export function pieceOf(text: string): PieceKind | undefined {
  const is = (s: string) => re(s).test(text);
  const invites = is("invit(?:e|es|ation|ations)|save the date");
  if (is("resum[eé]s?|résumés?|cv|curriculum vitae")) return "resume";
  if (is("certificates?|diplomas?")) return "certificate";
  if (is("(?:business|visiting|calling) cards?")) return "card";
  if (is("weddings?|engagement|marriage") && (invites || noun.test(text))) return "wedding";
  if (is("birthday|turn(?:s|ing) \\d+") && (invites || (is("party") && noun.test(text))))
    return "birthday";
  if (invites) return "invite";
  if (is("menus?|price list") && !is("menu (?:bar|icon|button)")) return "menu";
  if (is("hiring|job|jobs|vacanc\\w+|recruit\\w*|join our team") && !is("job done")) return "job";
  if (!noun.test(text) || ABSTRACT.test(text)) return undefined;
  if (
    is("(?:for|to) (?:rent|let)|(?:house|home|flat|apartment|condo|villa|property|land) for sale")
  )
    return "property";
  if (is("property|real estate|open house")) return "property";
  if (SELLS.test(text.replace(/\b(?:bake|yard|garage|jumble|book) sale\b/gi, ""))) return "shop";
  if (EVENT.test(text)) return "event";
  if (SHOP.test(text)) return "shop";
  if (is("product|launch|new \\w+ by")) return "product";
  if (is("flyer|flier|leaflet|handbill")) return "event";
  return undefined;
}
