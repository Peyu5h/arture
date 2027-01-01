import type { ResumeEdit } from "@arture/ai-client/resume";
import { sampleOf } from "@arture/resume/samples";
import { expect, it } from "vitest";
import * as Y from "yjs";
import { applyEdits } from "@/resume/ask/edit";
import { told } from "@/resume/ask/told";
import { COMMANDS } from "@/resume/commands";
import { ResumeSession } from "@/resume/session";

const open = () => {
  const s = new ResumeSession("t", new Y.Doc());
  s.cv.replace(sampleOf("office")!.resume);
  return s;
};
const work = (s: ResumeSession) => s.cv.value.sections.find((p) => p.kind === "work")!;
const first = (s: ResumeSession) => work(s).entries[0]!;
const edit = (s: ResumeSession, edits: ResumeEdit[], said = "") => applyEdits(s, edits, said);

it("shows a model every part with its id", () => {
  const s = open();
  const text = told(s.cv.value, 1, "We need Excel");
  expect(text).toContain(`[${first(s).id}] Operations coordinator | at Alder Logistics`);
  expect(text).toContain("1. Run the day to day of an office of 60 people");
  expect(text).toContain("in its own words:\nWe need Excel");
});

it("changes a point, moves a job and adds a part as one step", () => {
  const s = open();
  const { id } = first(s);
  const done = edit(s, [
    { do: "point", id, n: 1, text: "Ran an office of 60 people on two floors" },
    { do: "set", id, item: {}, at: 2 },
    { do: "part", kind: "interests", text: "Chess and gardens" },
    { do: "add", part: "languages", item: { label: "Spanish", items: "a little" } },
  ]);
  expect(done).toEqual({ ok: true });
  expect(work(s).entries[1]!.points[0]).toBe("Ran an office of 60 people on two floors");
  expect(s.cv.value.sections.at(-1)).toMatchObject({ kind: "interests", title: "Interests" });
  s.undo();
  expect(s.cv.value).toEqual(sampleOf("office")!.resume);
});

it("lets nothing through that nobody told it", () => {
  const s = open();
  const { id } = first(s);
  const was = s.cv.value;
  const claim = { do: "point", id, n: 1, text: "Saved 45% with SAP for Alder Logistics" } as const;
  const no = edit(s, [{ do: "look", design: "band" }, claim]);
  expect(no).toMatchObject({ ok: false });
  expect("error" in no && no.error).toContain('"45", "SAP" was not given');
  expect(s.cv.value).toEqual(was);
  expect(edit(s, [claim], "I saved 45% by moving us to SAP")).toEqual({ ok: true });
  const gap = { do: "point", id, n: 1, text: "Saved [how much] with [which tool]" } as const;
  expect(edit(s, [gap])).toEqual({ ok: true });
});

it("keeps nothing of a batch with a mistake in it", () => {
  const s = open();
  const no = edit(s, [
    { do: "look", design: "band" },
    { do: "remove", id: "nowhere" },
  ]);
  expect(no).toMatchObject({ ok: false });
  expect(s.cv.value.look.design).toBe("plain");
  expect(s.canRedo()).toBe(false);
});

it("names each action once", () => {
  const ids = COMMANDS.map((c) => c.id);
  expect(new Set(ids).size).toBe(ids.length);
});
