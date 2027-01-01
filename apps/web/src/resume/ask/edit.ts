import type { ResumeEdit } from "@arture/ai-client/resume";
import {
  type Entry,
  type Group,
  Group as GroupOf,
  invented,
  KINDS,
  newEntry,
  newId,
  type Section,
  textOf,
} from "@arture/resume";
import type { ResumeSession } from "../session";

class Mistake extends Error {}
const wrong = (why: string): never => {
  throw new Mistake(why);
};
type Edit<K extends ResumeEdit["do"]> = Extract<ResumeEdit, { do: K }>;
const given = <T extends object>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;

// a gap in brackets says that something is missing, so what is in it is no claim
const claims = (edits: readonly ResumeEdit[]) =>
  edits
    .flatMap((e) => {
      if (e.do === "person") return Object.values(e.set);
      if (e.do === "point") return [e.text];
      // names of parts are everybody's
      if (e.do === "part") return [e.text ?? ""];
      if (e.do !== "add" && e.do !== "set") return [];
      const { points = [], hidden: _, ...lines } = e.item;
      return [...Object.values(lines), ...points];
    })
    .map((t) => String(t ?? "").replace(/\[[^\]]*\]/g, ""));

class Batch {
  constructor(private s: ResumeSession) {}
  private parts = () => this.s.cv.value.sections;
  private part(name: string): Section {
    const all = this.parts();
    return (
      all.find((p) => p.id === name) ??
      all.find((p) => p.kind === name) ??
      wrong(`there is no part "${name}"`)
    );
  }
  private item(id: string) {
    for (const section of this.parts()) {
      const item = [...section.entries, ...section.groups].find((x) => x.id === id);
      if (item) return { section, item, ref: { section: section.id, item: id } };
    }
    return wrong(`there is no item "${id}"`);
  }

  person({ set }: Edit<"person">) {
    this.s.cv.setPerson(given(set));
  }
  look({ do: _, ...look }: Edit<"look">) {
    this.s.cv.setLook(given(look));
  }
  put({ id, kind, at, title, text, hidden }: Edit<"part">) {
    const to = at && at - 1;
    // one of each kind, so a second summary changes the first
    const was = id ? this.part(id) : this.parts().find((p) => p.kind === kind && kind !== "custom");
    if (was) {
      if (text !== undefined && was.shape !== "text") wrong(`${was.kind} has items, not a text`);
      this.s.cv.setSection(was.id, given({ title, text, hidden }));
      if (to !== undefined) this.s.cv.moveSection(was.id, Math.min(to, this.parts().length - 1));
      return;
    }
    if (!kind || !KINDS[kind]) return wrong("a new part needs its kind");
    this.s.cv.addSection(kind, given({ title, text, hidden }), to);
  }
  add({ part, item, at }: Edit<"add">) {
    const isKind = !this.parts().some((p) => p.id === part || p.kind === part) && KINDS[part];
    const section = this.part(isKind ? this.s.cv.addSection(part) : part);
    if (section.shape === "text") return wrong(`${section.kind} is a text; use part with its text`);
    const { label, items, ...rest } = given(item) as Partial<Entry & Group>;
    const made =
      section.shape === "groups"
        ? GroupOf.parse({ id: newId(), label, items })
        : newEntry(rest as Partial<Entry>);
    this.s.cv.addItem(section.id, made, at && at - 1);
  }
  set({ id, item, at }: Edit<"set">) {
    const { section, ref } = this.item(id);
    this.s.cv.setItem(ref, given(item) as Partial<Entry>);
    const count = section.shape === "groups" ? section.groups.length : section.entries.length;
    if (at) this.s.cv.moveItem(ref, Math.min(at, count) - 1);
  }
  point({ id, n, text }: Edit<"point">) {
    const { item, ref } = this.item(id);
    const points = "points" in item ? item.points : wrong(`"${id}" has no points`);
    if (n > points.length + 1) wrong(`"${id}" has ${points.length} points`);
    const next = text.trim() ? points.toSpliced(n - 1, 1, text.trim()) : points.toSpliced(n - 1, 1);
    this.s.cv.setItem(ref, { points: next });
  }
  remove({ id }: Edit<"remove">) {
    if (this.parts().some((p) => p.id === id)) this.s.cv.dropSection(id);
    else this.s.cv.dropItem(this.item(id).ref);
  }
}

// one batch as one step back. nothing of it stays when a part of it is wrong, or is not true
export function applyEdits(s: ResumeSession, edits: readonly ResumeEdit[], said: string) {
  const { cv } = s;
  const made = invented(claims(edits).join("\n"), [
    textOf({ ...cv.value, sections: cv.value.sections.map(whole) }),
    JSON.stringify(cv.value.person),
    said,
  ]);
  if (made.length)
    return {
      ok: false as const,
      error: `nothing was changed: ${made.map((m) => `"${m}"`).join(", ")} was not given by the resume or the person. leave it out, put a gap in square brackets, or ask`,
    };
  const before = cv.history.undoStack.length;
  const batch = new Batch(s);
  try {
    cv.edit(() => {
      for (const e of edits) {
        if (e.do === "part") batch.put(e);
        else batch[e.do](e as never);
      }
    });
    return { ok: true as const };
  } catch (e) {
    while (cv.history.undoStack.length > before) cv.history.undo();
    cv.history.clear(false, true);
    if (e instanceof Mistake)
      return { ok: false as const, error: `nothing was changed: ${e.message}` };
    throw e;
  }
}
// what is kept off the page is true as well
const whole = (p: Section): Section => ({
  ...p,
  hidden: false,
  entries: p.entries.map((e) => ({ ...e, hidden: false })),
});
