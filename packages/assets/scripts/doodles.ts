import { readFileSync } from "node:fs";
import type { Icon } from "./sets.ts";

// Open Doodles by Pablo Stanley (CC0), bodies filled white so they read on any background
export const DOODLES: Record<string, string> = {
  "heart-in-hands": "love, kindness, charity, care, romance, gratitude, donation",
  "person-dancing-to-music": "party, celebration, dance, music, fun, festival, joy",
  "person-with-coffee": "coffee, cafe, morning, energy, breakfast, caffeine, drink",
  "person-running-fast": "speed, fitness, race, marathon, sport, hurry, delivery",
  "person-meditating": "yoga, calm, wellness, mindfulness, relax, zen, mental health",
  "person-with-plant": "plant, nature, garden, sustainability, growth, eco, green",
  "person-with-book": "reading, study, education, school, learning, student, library",
  "person-unboxing": "delivery, package, shopping, order, gift, ecommerce, surprise",
  "person-petting-dog": "dog, pet, animal, friendship, vet, adoption, care",
  "person-with-ice-cream": "ice cream, dessert, summer, sweet, treat, food, fun",
  "person-jumping-with-dog": "dog, pet, joy, freedom, play, outdoor, fun",
  "person-reading-by-plant": "reading, book, home, weekend, relax, cosy, study",
  "person-taking-selfie": "selfie, phone, photo, social media, influencer, camera, travel",
  "person-roller-skating": "roller skate, sport, retro, fun, speed, balance, summer",
  "person-dropping-papers": "mistake, chaos, busy, office, work, deadline, stress",
  "person-reading-in-chair": "reading, books, study, education, home, research, homework",
  "person-on-phone": "phone, chat, texting, social media, app, message, relax",
  "person-rocking-out": "music, concert, party, dance, rock, celebration, energy",
  "person-jumping": "jump, success, energy, freedom, joy, celebration, sport",
  "person-lounging": "relax, weekend, lazy, casual, holiday, rest, break",
  "person-jogging": "jogging, fitness, exercise, health, workout, sport, running",
  "person-on-swing": "swing, playground, freedom, childhood, fun, happy, play",
  "ballet-dancer": "ballet, dance, performance, art, stage, grace, theatre",
  "person-sprinting": "sprint, launch, speed, start, race, hurry, startup",
  "person-strolling": "walk, stroll, casual, fashion, lifestyle, confident, happy",
  "person-stepping-out": "dance, groove, happy, energetic, party, step, fun",
  "person-resting": "rest, sitting, thinking, calm, break, bored, waiting",
  "person-floating": "space, dream, imagination, fall, surreal, abstract, fun",
  "person-levitating": "magic, sleep, dream, relax, surreal, imagination, weightless",
};

export const doodles = () =>
  Object.keys(DOODLES).map((name) => {
    const svg = readFileSync(new URL(`../art/doodles/${name}.svg`, import.meta.url), "utf8");
    const [, box, body] = svg.match(/viewBox="([^"]+)">(.+)<\/svg>/s)!;
    const [left, top, width, height] = box!.split(" ").map(Number) as [
      number,
      number,
      number,
      number,
    ];
    return { name, icon: { body: body!, left, top, width, height } satisfies Icon };
  });
