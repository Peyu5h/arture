import { describe, expect, it } from "vitest";
import { getTemplate } from "../src";
import { startFor } from "../src/find/start";

const STARTS: [ask: string, slug: string][] = [
  ["Satyanarayan puja invite in Hindi. Saturday 20 February, 10 am", "satyanarayan-puja"],
  ["सत्यनारायण पूजा का निमंत्रण बनाओ", "satyanarayan-puja"],
  ["Diwali party invitation for our society", "diwali-invite"],
  ["Deepawali get together invite, 8 November", "diwali-invite"],
  ["দুর্গা পূজার আমন্ত্রণ", "durga-puja"],
  ["Ganpati darshan invite in Marathi", "ganesh-chaturthi"],
  ["garba night poster", "garba-invite"],
  ["Iftar dinner invitation", "eid-invite"],
  ["Holi party flyer", "holi-invite"],
  ["Rakhi lunch invite", "raksha-bandhan"],
  ["Uttarayan kite festival invite", "makar-sankranti"],
  ["Onam sadhya invitation", "onam-invite"],
  ["பொங்கல் அழைப்பிதழ்", "pongal-invite"],
  ["Dahi handi poster", "janmashtami"],
  ["Ramlila and Ravan dahan poster", "dussehra-mela"],
  ["Gurpurab kirtan invite", "gurpurab"],
  ["Vaisakhi mela poster", "baisakhi-mela"],
  ["Griha pravesh invitation in Hindi", "griha-pravesh"],
  ["Housewarming invite for our new flat", "griha-pravesh"],
  ["Grand opening poster for our shop Aaradhya Sarees. Friday 8 January", "shop-opening"],
  ["Invite for the opening of my bakery. Near the Post Office, Sale Road", "shop-opening"],
  ["Hindu wedding invitation for Rohan and Meera", "shubh-vivah"],
  ["शादी का कार्ड", "shubh-vivah"],
  ["Wedding invitation for Anna and Tom", "garden-wedding"],
  ["Birthday party invite for my daughter Anaya turning 6", "balloon-birthday"],
  ["Dinosaur birthday invite for Leo", "dinosaur-party"],
];
const NEW = [
  "Diwali sale poster 40% off",
  "Diwali instagram story",
  "Holi post for my page",
  "Happy Diwali poster",
  "Minimal wedding invitation, only type",
  "Birthday invite for my dad's 60th",
  "Invite for my wife turning 40, birthday dinner",
  "Wedding anniversary dinner invite",
  "Festival line-up poster",
  "Coffee shop menu",
  "Jazz night poster",
  "Holiday party flyer",
  "Reid family reunion invite",
];

describe("the finished design a request begins from", () => {
  it.each(STARTS)("%s: %s", (ask, slug) => {
    expect(startFor(ask)).toBe(slug);
    expect(getTemplate(slug)).toBeDefined();
  });
  it.each(NEW)("%s is drawn new", (ask) => expect(startFor(ask)).toBeUndefined());
});
