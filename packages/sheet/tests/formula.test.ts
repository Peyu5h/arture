import { expect, it } from "vitest";
import * as Y from "yjs";
import { Book, fromKept, scan, shifted, toKept } from "../src";

function start() {
  const book = new Book(new Y.Doc(), { rows: 1000, cols: 100 });
  const one = book.addSheet("Plan");
  const two = book.addSheet("My data");
  return {
    book,
    one,
    two,
    rows: (id: string) => book.sheet(id)!.y.get("rows") as Y.Array<unknown>,
  };
}

it("takes a formula apart", () => {
  const kinds = (s: string) => scan(s).map((t) => `${t.kind}:${t.text}`);
  expect(kinds(`SUM(A1:$B$2,'My s'!C3)&"A1"`)).toEqual([
    "call:SUM",
    "sign:(",
    "ref:A1:$B$2",
    "sign:,",
    "ref:'My s'!C3",
    "sign:)",
    "sign:&",
    'text:"A1"',
  ]);
  expect(kinds("LOG10(1)+A:A+2:3>=1e5")).toEqual(
    "call:LOG10 sign:( number:1 sign:) sign:+ ref:A:A sign:+ ref:2:3 sign:>= number:1e5".split(" "),
  );
  expect(kinds("ABCD1+tax_rate").map((k) => k.split(":")[0])).toEqual(["name", "sign", "name"]);
});

it("references follow their cells", () => {
  const { book, one, rows } = start();
  const kept = toKept("=SUM(A2:A5)+$B$3*2", one, book);
  const now = () => fromKept(kept, one, book);
  expect(now()).toBe("=SUM(A2:A5)+$B$3*2");
  rows(one).push([{ op: "add", id: "k", n: 2, at: "3" }]);
  expect(now()).toBe("=SUM(A2:A7)+$B$3*2");
  // the last row of the range goes, the one the single reference stands on too
  rows(one).push([
    {
      op: "del",
      runs: [
        ["", 4, 1],
        ["", 2, 1],
      ],
    },
  ]);
  expect(now()).toBe("=SUM(A2:A5)+#REF!*2");
  rows(one).delete(1, 1);
  expect(now()).toBe("=SUM(A2:A7)+$B$3*2");
});

it("references to other sheets survive renaming and rows, not deleting", () => {
  const { book, one, two, rows } = start();
  const kept = toKept("='My data'!A1+SUM('My data'!A:A)+Nowhere!A1", one, book);
  rows(two).push([{ op: "add", id: "k", n: 1, at: "0" }]);
  book.root.get(two)!.set("name", "Costs");
  expect(fromKept(kept, one, book)).toBe("=Costs!A2+SUM(Costs!A:A)+Nowhere!A1");
  book.root.delete(two);
  expect(fromKept(kept, one, book)).toBe("=#REF!+SUM(#REF!)+Nowhere!A1");
});

it("copying moves what is not fixed", () => {
  const { book, one } = start();
  const kept = toKept("=A2+$A2+A$2+$A$2+SUM(B:B)", one, book);
  const at = (dr: number, dc: number) => fromKept(shifted(kept, one, [dr, dc], book), one, book);
  expect(at(1, 1)).toBe("=B3+$A3+B$2+$A$2+SUM(C:C)");
  expect(at(-2, 0)).toBe("=#REF!+#REF!+A$2+$A$2+SUM(B:B)");
});
