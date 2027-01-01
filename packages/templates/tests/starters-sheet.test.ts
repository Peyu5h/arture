import { expect, it } from "vitest";
import { findStarters } from "../src/starters";

it.each([
  ["who has to clean the bathroom", "chores"],
  ["when will my loan be paid back", "loan"],
  ["see where my money goes", "budget"],
  ["how much did everyone pay on holiday", "trip"],
  ["keep track of hours worked", "timesheet"],
  ["who works on saturday", "rota"],
  ["students marks", "grades"],
  ["what do we have left in the storeroom", "stock"],
  ["send a bill", "invoice"],
  ["how much should i charge", "pricing"],
  ["are we going to run out of money", "cashflow"],
  ["things to do", "tasks"],
  ["stop smoking", "habits"],
  ["put money aside for a car", "savings"],
  ["follow up with customers", "clients"],
])("finds a sheet for: %s", (query, id) => {
  const { found } = findStarters(query, { kind: "sheet" });
  expect(found.slice(0, 2).map((s) => s.id)).toContain(id);
});
