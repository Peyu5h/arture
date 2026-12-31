import { type as write } from "@arture/sheet";
import { expect, test, vi } from "vitest";
import * as Y from "yjs";
import { Session } from "@/sheet/session";

// nothing is worked out here, so no worker starts
vi.stubGlobal("window", { setTimeout: () => 0 });

test("a chart of a part of the numbers does not cover the rest of them", () => {
  const s = new Session("s", new Y.Doc(), null);
  const rows = [
    ["Month", "Coffee", "Tea", "Total"],
    ["Jan", "820", "410", "1230"],
    ["Feb", "870", "430", "1300"],
  ];
  write(
    s.book,
    s.sheet,
    rows.flatMap((row, r) => row.map((text, c) => ({ r, c, text }))),
  );
  s.select([{ r0: 0, c0: 0, r1: 2, c1: 1 }], { r: 0, c: 0 });
  s.addChart("line");
  expect(s.sheet.cols.index(s.sheet.charts[0]!.col)).toBeGreaterThan(3);
});
