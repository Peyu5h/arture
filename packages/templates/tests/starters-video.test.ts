import { expect, it } from "vitest";
import { findStarters } from "../src/starters";

it.each([
  ["show off a new product", "product-teaser"],
  ["my friend turns thirty", "birthday-wish"],
  ["we go live in ten minutes", "starting-soon"],
  ["pictures of our wedding", "photo-story"],
  ["invite people to a party", "event-promo"],
  ["we are looking for volunteers", "join-us"],
  ["short film intro", "film-opening"],
  ["what customers say about us", "kind-words"],
  ["sell my house", "home-tour"],
  ["black friday", "flash-sale"],
  ["explain how to do something", "three-tips"],
  ["results for our donors", "year-in-numbers"],
  ["how the garden looked before", "before-and-after"],
  ["trip with friends", "weekend-reel"],
])("finds a video for: %s", (query, id) => {
  const { found } = findStarters(query, { kind: "video" });
  expect(found.slice(0, 2).map((s) => s.id)).toContain(id);
});
