import { expect, it } from "vitest";
import { findStarters } from "../src/starters";

it.each([
  ["tell people i am away", "story"],
  ["we need a new colleague", "hiring"],
  ["black friday", "sale"],
  ["picture for my youtube video", "thumbnail"],
  ["sell my old bike", "product"],
  ["rent out my room", "rent"],
  ["invite people to a concert", "gig"],
  ["our band has a new album", "record"],
  ["show how the bathroom looked before", "change"],
  ["send a card to grandma", "postcard"],
  ["which photo is best", "contact"],
  ["say thanks to a customer", "thanks"],
  ["linkedin", "banner"],
  ["evening class", "workshop"],
])("finds a picture for: %s", (query, id) => {
  const { found } = findStarters(query, { kind: "photo" });
  expect(found.slice(0, 2).map((s) => s.id)).toContain(id);
});
