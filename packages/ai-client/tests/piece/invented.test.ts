import { expect, test } from "vitest";
import { invented } from "../../src/piece/invented";

const ASK =
  "Birthday invitation for Mia turning 7, Saturday 14 June, 3 to 6.30 pm, 12 Maple Lane. RSVP to Nora, 555 0142, tickets $4.5";

test("theirs in other clothes is still theirs", () => {
  for (const words of [
    "MIA IS 7!",
    "SAT 14 JUN",
    "14 | 06",
    "15:00 to 18:30",
    "3 pm to 6:30 PM",
    "12 MAPLE LANE",
    "RSVP to Nora 5550142",
    "$4.50",
    "You're invited",
  ])
    expect([words, invented(words, ASK)]).toEqual([words, []]);
  expect(invented("Sunday, half past two, 14:30", "Sunday at half past two")).toEqual([]);
  expect(invented("Monday 20 September 2027", "20 September 2027")).toEqual([]);
  expect(invented("4 April 27", "on 04/04/2027")).toEqual([]);
  expect(invented("Everything you may need for a sunny day", "a shop poster")).toEqual([]);
});

test("a fact nobody gave is found", () => {
  for (const [words, found] of [
    ["Call 555 0199", ["555 0199"]],
    ["48 Harbour Street", ["48 Harbour Street"]],
    ["hello@mia.party", ["hello@mia.party"]],
    ["www.miaparty.com", ["www.miaparty.com"]],
    ["From $9", ["$9"]],
    ["Now 30% off", ["30%"]],
    ["Friday 14 June", ["Friday"]],
    ["14 July", ["July"]],
    ["Doors 8 pm", ["8 pm"]],
    ["Est. 1998", ["1998"]],
    ["RSVP to Hannah", ["RSVP to Hannah"]],
    ["with DJ Marlow", ["DJ Marlow"]],
  ] as const)
    expect([words, invented(words, ASK)]).toEqual([words, found]);
});
