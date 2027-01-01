import { expect, it } from "vitest";
import { findStarters } from "../src/starters";

it.each([
  ["my tenant has to sign something", "let"],
  ["a friend owes me money", "loan"],
  ["somebody hurt their foot at work", "incident"],
  ["ask parents if we can photograph the children", "release"],
  ["keep my idea secret", "nda"],
  ["get my train ticket money back from work", "expenses"],
  ["they finished the course", "certificate"],
  ["gift for a birthday", "voucher"],
  ["graph paper", "paper"],
  ["what did guests think", "feedback"],
  ["close the shop at night", "opening"],
  ["offer with a price for a customer", "quote"],
  ["moving out of the flat", "handover"],
  ["who wants to come to the camp", "signup"],
])("finds a form for: %s", (query, id) => {
  const { found } = findStarters(query, { kind: "pdf" });
  expect(found.slice(0, 2).map((s) => s.id)).toContain(id);
});
