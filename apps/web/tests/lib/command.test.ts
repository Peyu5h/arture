import { expect, it } from "vitest";
import { type Command, offered, runNamed } from "@/lib/command";

type Thing = { bold: boolean; chosen: boolean };
const COMMANDS: Command<Thing>[] = [
  {
    id: "bold",
    label: "Bold",
    group: "Text",
    name: (t) => (t.bold ? "Not bold" : "Bold"),
    when: (t) => t.chosen,
    run: (t) => {
      t.bold = !t.bold;
    },
  },
  { id: "open", label: "Open a file", group: "File", keys: "Mod O", asks: true, run: () => {} },
];

const choose = (t: Thing) => (on: string) => {
  if (on !== "it") return `there is no "${on}"`;
  t.chosen = true;
};
const run = (t: Thing, q: object) => runNamed(t, COMMANDS, q, choose(t));

it("lists what a model can do, and does it", async () => {
  const t = { bold: false, chosen: true };
  expect(offered(t, COMMANDS)).toEqual(["bold: Bold"]);
  expect(await run(t, {})).toEqual({ ok: true, text: "bold: Bold" });
  expect(await run(t, { id: "bold" })).toEqual({ ok: true, text: "done: Bold" });
  expect(t.bold).toBe(true);
  expect(offered(t, COMMANDS)).toEqual(["bold: Not bold"]);
});

it("says what is in the way, and changes nothing", async () => {
  const t = { bold: false, chosen: false };
  const why = async (id: string, on?: string) => {
    const r = await run(t, { id, on });
    return r.ok ? "" : r.error;
  };
  expect(await why("bold")).toContain("cannot be done now");
  expect(await why("open")).toContain("only the person can do");
  expect(await why("bald")).toContain('no action "bald"');
  expect(await why("bold", "that")).toContain('no "that"');
  expect(offered(t, COMMANDS)).toEqual(["bold: Bold (not now)"]);
  expect(t.bold).toBe(false);
});

it("chooses what it is told to first", async () => {
  const t = { bold: false, chosen: false };
  expect(await run(t, { id: "bold", on: "it" })).toMatchObject({ ok: true });
  expect(t.bold).toBe(true);
});
