import { expect, test } from "vitest";
import { missing, pieceOf, read } from "../../src/piece";

const reads = (text: string) => {
  const kind = pieceOf(text);
  return { kind, held: !!kind && missing(kind, text), said: kind && read(text, kind) };
};

test("a request that says what matters is never held up", () => {
  for (const text of [
    "Birthday invitation for Mia turning 7, Saturday 14 June, 3 to 6 pm, 12 Maple Lane. Jungle theme. RSVP to Nora, 555 0142",
    "Wedding invitation for Clara and Theo, Saturday 20 September 2027, 4 pm, Fernhill House, 8 Orchard Road",
    "Opening poster for a bakery called Crumb & Co, opens Friday 6 March at 8 am, 24 Station Street",
    "Poster for a phone repair shop, QuickFix, screens repaired in 30 minutes, batteries from $29, 41 High Street, call 555 0163",
    "Menu for The Corner Cafe: espresso 3, cappuccino 4, avocado toast 9",
    "Flyer for a beginners yoga class, Tuesdays 6.30 pm, Studio Nine, 3 Willow Court, $12 a class",
    "Housewarming invitation, Sam and Jules, Sunday 5 October from 5 pm, Flat 4, 17 Canal Street, bring a plant",
    "We are hiring poster: barista, part time, Harbour Coffee, weekends, apply at jobs@harbourcoffee.example by 30 April",
    "Sale poster for our food stall, Smoky Wok, buy one noodle box get one free, this Friday 12 to 9, Night Market, Dock Street",
    "School fair poster, Hillview Primary, Saturday 17 May 11 am to 4 pm, games, cake stall, free entry",
    "Three options for a farmers market poster, Saturdays 8 to 1 at Mill Square",
    "Poster for a jazz night, Friday 9 pm, Blue Door",
    "party invitation saturday 7pm at the old mill",
    "Business card for Nora Lind, architect, 555 0142",
  ])
    expect([text, reads(text).held]).toEqual([text, false]);
});

test("one that leaves out what only they know is", () => {
  for (const [text, kind] of [
    ["wedding invitation", "wedding"],
    ["Make a birthday invite for my son Leo", "birthday"],
    ["Can you make a flyer for our garden party on Sunday?", "event"],
    ["poster for my band", "event"],
    ["poster for my shop", "shop"],
    ["business card for a florist", "card"],
    ["we are hiring a barista poster", "job"],
    ["certificate for Ana Reyes", "certificate"],
    ["2 bed flat for rent flyer", "property"],
    ["cafe menu", "menu"],
    ["resume", "resume"],
  ]) {
    const r = reads(text!);
    expect([text, r.kind, r.held]).toEqual([text, kind, true]);
  }
});

test("nor is a picture, a thought or a change", () => {
  for (const text of [
    "Minimalist typographic poster of the quote: Less noise, more signal.",
    "An abstract art print for a living room wall",
    "A vintage-style travel poster for a mountain lake",
    "a seamless pattern of lemons",
    "Make this design bolder and more modern, keep the words",
    "logo for a cafe",
    "Spring open day",
  ])
    expect([text, reads(text).kind]).toEqual([text, undefined]);
});

test("what is said already fills in the card", () => {
  expect(reads("Make a birthday invite for my son Leo").said).toEqual({ who: "Leo" });
  expect(reads("Can you make a flyer for our garden party on Sunday?").said).toEqual({
    date: "Sunday",
    what: "garden party",
  });
  expect(reads("wedding invitation for Clara and Theo at Fernhill House").said).toEqual({
    who: "Clara and Theo",
    place: "Fernhill House",
  });
  expect(reads("we are hiring a barista poster").said).toEqual({ role: "barista" });
  expect(reads("40% off all running shoes this weekend only at Stride Lab, poster").said).toEqual({
    date: "this weekend",
    offer: "40% off all running shoes",
    place: "Stride Lab",
    shop: "Stride Lab",
  });
  expect(read("Menu for The Corner Cafe: espresso 3, iced latte 5. Open 8 to 5", "menu")).toEqual({
    items: "espresso 3, iced latte 5",
    shop: "The Corner Cafe",
    time: "8 to 5",
  });
});

test("facts from before count as said", () => {
  const known = { who: "Clara and Theo", date: "20 September", place: "Fernhill House" };
  expect(missing("wedding", "same invitation for the back side", known)).toBe(false);
  expect(missing("wedding", "same invitation for the back side")).toBe(true);
});
