import { type FieldId, PIECE, type PieceKind } from "./kinds";
import {
  CAP,
  DATES,
  EMAIL,
  first,
  ITEM,
  OFFER,
  PRICE,
  PROPER,
  phoneOf,
  placeOf,
  SITE,
  TIMES,
} from "./patterns";

export type Facts = Partial<Record<FieldId, string>>;

const NOUN = "(?:poster|flyer|flier|leaflet|banner|invit\\w+|post|story|ad|certificate|menu|card)";
const NAME = `${CAP}(?:\\s+(?:(?:and|&|of|the)\\s+)?[A-Z&][\\w'&-]*)*`;
const PAIR = new RegExp(`\\b(${CAP}\\s+(?:and|&)\\s+${CAP})\\b`);
const FOR = new RegExp(
  `\\b(?:for|to)\\s+(?:(?:my|our)\\s+(?:\\w+\\s+){1,2}?)?(${NAME})|\\b(${CAP})(?:'s\\b|\\s+(?:is\\s+)?turn)`,
);
const ROLE =
  /\b(?:hiring|looking for|recruiting|we need|vacancy for|job (?:post|ad)?\s*for)\s+(?:an?\s+)?((?!poster|post\b)[a-z][a-z -]{2,30}?)(?=\s*(?:,|\.|$|\b(?:at|for|in|poster|post|ad|flyer)\b))|\b(?!no\b|experience\b)([a-z][a-z-]+) (?:needed|wanted)\b|:\s*([a-z][a-z ]+?)\s*(?:,|$)/;
const CALLED = new RegExp(`\\b(?:called|named)\\s+(${NAME})`);
const AT = new RegExp(`\\b(?:for|at)\\s+(${NAME})`);
// "poster for a jazz night" is about a jazz night, "jazz night poster" as well
const ABOUT = [
  new RegExp(`\\b${NOUN}\\s+(?:for|about|to)\\s+(?:(?:an?|the|our|my)\\s+)?([^,.;:]+)`, "i"),
  new RegExp(
    `^(?:(?:please|can|could|you|make|create|design|draw|me|an?|the|our|new|instagram)\\s+)*([\\w' -]+?)\\s+${NOUN}\\b`,
    "i",
  ),
];
const DAYS = new RegExp(`\\s*\\b(?:on|this|next|every|from|at)?\\s*(?:${DATES.join("|")}).*$`, "i");

const got = (text: string, ...all: RegExp[]) => {
  for (const r of all) {
    const m = text.match(r);
    if (m) return m.slice(1).find(Boolean) ?? m[0];
  }
};

// what a request says already, as far as plain reading goes; it only fills in the card
export function read(text: string, kind: PieceKind): Facts {
  const facts: Facts = {};
  const has = (id: FieldId) => PIECE[kind].fields.some((f) => f.id === id);
  const put = (id: FieldId, v: string | undefined) => {
    if (has(id) && v?.trim()) facts[id] ??= v.trim();
  };
  // each is taken out of the text, so a number is not read twice
  const email = got(text, EMAIL);
  const mailed = text.replace(email ?? "\0", " ");
  const phone = phoneOf(mailed);
  const plain = mailed.replace(phone ?? "\0", " ");
  const date = first(plain, DATES);
  const place = placeOf(plain);
  // names that stand on their own between commas and are nothing else
  const alone = text
    .split(/[,;:\n]|\.\s/)
    .slice(1)
    .map((x) => x.trim())
    .filter((x) => PROPER.test(x) && !first(x, [...DATES, ...TIMES]) && !place?.includes(x));
  const people = kind === "wedding" || kind === "invite" ? got(text, PAIR, FOR) : got(text, FOR);

  put("date", date);
  put("time", first(plain.replace(date ?? "\0", " "), TIMES));
  put("place", place);
  put("price", got(plain, PRICE));
  if (!/^free (?:entry|admission)/i.test(got(plain, OFFER) ?? "")) put("offer", got(plain, OFFER));
  put("age", got(text, /\bturn(?:s|ing)\s+(\d+)|\b(\d+)(?:st|nd|rd|th)\s+birthday/i));
  put("role", got(text, ROLE));
  put("phone", phone);
  put("email", email);
  put("contact", got(plain, SITE) ?? (has("phone") ? undefined : phone));
  if (!has("email")) put("contact", email);
  if (kind === "event") put("place", alone[0]);
  put("who", kind === "card" || kind === "resume" ? (got(text, FOR) ?? alone[0]) : people);
  put(
    "shop",
    got(text, CALLED) ?? alone[0] ?? (kind === "certificate" ? undefined : got(text, AT)),
  );
  if (kind === "menu") {
    const items = [...text.matchAll(ITEM)].map((m) => m[0].trim());
    if (items.length > 1) put("items", items.join(", "));
  }
  const about = kind === "certificate" ? undefined : got(text, ...ABOUT)?.replace(DAYS, "");
  // a bare "poster for Sam" says who and not what
  if (about && about !== facts.who) put("what", about);
  return facts;
}

// long or full enough to be worked from as it stands
const RICH = { facts: 4, letters: 220 };

// true when what the piece needs is neither said nor known from before, so the person is asked
// before anything is drawn
export function missing(kind: PieceKind, text: string, known: Facts = {}) {
  const said = read(text, kind);
  if (text.length > RICH.letters || Object.keys(said).length >= RICH.facts) return false;
  const all = { ...known, ...said };
  return PIECE[kind].need.some((any) => !any.some((id) => all[id]));
}
