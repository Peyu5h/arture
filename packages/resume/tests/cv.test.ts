import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { Cv, newEntry } from "../src";
import { sampleOf } from "../src/samples";

const open = () => {
  const cv = new Cv(new Y.Doc());
  cv.replace(sampleOf("office")!.resume);
  return cv;
};
const work = (cv: Cv) => cv.value.sections.find((s) => s.kind === "work")!;

describe("a resume in a document", () => {
  it("comes back as it was put in", () => {
    expect(open().value).toEqual(sampleOf("office")!.resume);
  });

  it("takes the letters of a word back in one step, and each other edit in its own", () => {
    const cv = open();
    for (const name of ["C", "Cl", "Cla"]) cv.setPerson({ name }, "name");
    cv.setPerson({ headline: "Boss" }, "headline");
    cv.history.undo();
    expect(cv.value.person).toMatchObject({ name: "Cla", headline: "Operations coordinator" });
    cv.history.undo();
    expect(cv.value.person.name).toBe("Claire Donnelly");
  });

  it("moves parts and jobs, and back again", () => {
    const cv = open();
    const order = () => cv.value.sections.map((s) => s.kind);
    const was = order();
    cv.moveSection(cv.value.sections.at(-1)!.id, 0);
    expect(order()).toEqual([was.at(-1), ...was.slice(0, -1)]);
    cv.history.undo();
    expect(order()).toEqual(was);
    const [first, second] = work(cv).entries;
    cv.moveItem({ section: work(cv).id, item: first!.id }, 1);
    expect(work(cv).entries.map((e) => e.id)).toEqual([second!.id, first!.id]);
    cv.moveItem({ section: work(cv).id, item: first!.id }, 9);
    expect(work(cv).entries.map((e) => e.id)).toEqual([second!.id, first!.id]);
  });

  it("changes the design and keeps every word", () => {
    const cv = open();
    const { sections, person } = cv.value;
    cv.setLook({ design: "sidebar" });
    expect(cv.value.sections).toEqual(sections);
    expect(cv.value.person).toEqual(person);
  });

  it("merges what two people wrote at once", () => {
    const a = open();
    const b = new Cv(new Y.Doc());
    Y.applyUpdate(b.doc, Y.encodeStateAsUpdate(a.doc));
    a.addItem(work(a).id, newEntry({ title: "From a" }), 0);
    b.setSection(b.value.sections[0]!.id, { text: "From b" });
    Y.applyUpdate(b.doc, Y.encodeStateAsUpdate(a.doc));
    expect(work(b).entries[0]!.title).toBe("From a");
    expect(b.value.sections[0]!.text).toBe("From b");
  });

  it("leaves out a part it cannot read instead of failing", () => {
    const cv = open();
    const odd = new Y.Map<unknown>([
      ["id", "x"],
      ["shape", "hologram"],
    ]);
    cv.doc.getArray("resume:sections").insert(0, [odd]);
    expect(cv.value.sections).toHaveLength(5);
  });
});
