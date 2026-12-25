import type { UIMessage } from "ai";
import { expect, test } from "vitest";
import { factsPart, openWork } from "../src/open-work";

const said = (...parts: object[]) => [{ id: "u", role: "user", parts }] as unknown as UIMessage[];
const page = { x: 0, y: 0, w: 1080, h: 1350, background: "#ffffff" };
const doc = (items: object[] = []) => ({ ok: true, pageId: "p", page, items });

test("a new piece is told how its kind is made, an edit is not", () => {
  const ask = said({ type: "text", text: "Wedding invite" });
  const piece = { kind: "wedding", look: "evening" };
  const fresh = openWork({ doc: doc(), piece }, ask);
  expect(fresh.system).toMatch(/A WEDDING INVITATION.*They picked this look, /s);
  expect(fresh.photo).toBe(true);
  expect(openWork({ doc: doc() }, ask).system).not.toMatch(/A WEDDING INVITATION/);
  expect(openWork({ doc: doc(), piece: { kind: "rocket" } }, ask).photo).toBeUndefined();
  // their own photo is there already, so none is looked for
  const own = { ...piece, photo: { id: "own-1", w: 900, h: 600 } };
  const mine = openWork({ doc: doc(), piece: own }, ask);
  expect(mine.photo).toBe(false);
  expect(mine.system).toMatch(/photo:own-1/);
});

test("facts and stand-ins stay apart on their way to the model", () => {
  const facts = { shop: "QuickFix", phone: "000 000 0000" };
  const part = factsPart({
    type: "data-facts",
    data: { kind: "shop", facts, samples: ["phone"] },
  });
  expect(part?.text).toMatch(/^FACTS.*Shop: QuickFix.*STAND-INS.*Phone: 000 000 0000$/s);
  expect(factsPart({ type: "data-other", data: {} })).toBeUndefined();
});
