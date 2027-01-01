import {
  type Entry,
  Group,
  KINDS,
  LOOK,
  newEntry,
  newId,
  newSection,
  Person,
  type Resume,
  type Section,
} from "../model";
import { BULLET, DATES, EMAIL, kindOf, PHONE, roleish, WEB } from "./words";

// a line of somebody's file. big for one that stands out, as titles do
export type ReadLine = { text: string; big?: boolean; gap?: boolean };

// a resume out of the lines of another one. what fits nowhere is kept as text, never dropped
export function readLines(input: readonly (string | ReadLine)[]): Resume {
  const lines = input
    .map((l) => (typeof l === "string" ? { text: l } : l))
    .map((l) => ({ ...l, text: l.text.replace(/[\u00a0\t ]+/g, " ").trim() }))
    .filter((l) => l.text && !/^(page )?\d+ ?(\/|of) ?\d+$/i.test(l.text));
  const at = lines.flatMap((l, i) => {
    const kind = isTitle(l) ? kindOf(l.text) : null;
    return kind ? [{ i, kind }] : [];
  });
  const person = readPerson(lines.slice(0, at[0]?.i ?? lines.length));
  const sections = at.map(({ i, kind }, n) =>
    readSection(kind, lines[i]!.text, lines.slice(i + 1, at[n + 1]?.i ?? lines.length)),
  );
  // a contact block further down, as some sites write it
  const all = lines.map((l) => l.text).join("\n");
  person.person.email ||= EMAIL.exec(all)?.[0] ?? "";
  return {
    person: person.person,
    sections: [
      ...person.rest,
      ...sections.filter((s) => s.text || s.entries.length || s.groups.length),
    ],
    look: LOOK,
  };
}
const isTitle = ({ text }: ReadLine) =>
  /^[^\p{L}]*\p{Lu}/u.test(text) && !BULLET.test(text) && !/[,;.]/.test(text.slice(0, -1));

function readPerson(lines: readonly ReadLine[]) {
  const person = Person.parse({});
  const webs: string[] = [];
  const left: string[] = [];
  // the name is the largest thing on the page, or else the first
  const top = lines.findIndex((l) => l.big);
  const order = top > 0 ? [lines[top]!, ...lines.filter((_, i) => i !== top)] : lines;
  for (const { text } of order) {
    const email = EMAIL.exec(text)?.[0];
    const rest = email ? text.replace(email, " | ") : text;
    if (email) person.email ||= email;
    const phone = PHONE.exec(rest)?.[0];
    if (phone && phone.replace(/\D/g, "").length >= 7) person.phone ||= phone.trim();
    const said = phone ? rest.replace(phone, " | ") : rest;
    const web = [...said.matchAll(new RegExp(WEB, "gi"))].map((m) => m[0]);
    webs.push(...web);
    const words = web.reduce((t, w) => t.replace(w, " | "), said);
    const parts = words
      .split(/\s*[|·•]\s*|\s{2,}/)
      .map((p) =>
        p
          .replace(/^(e-?mail|phone|tel|mobile|address|website|linkedin|github)\s*:?\s*/i, "")
          .trim(),
      )
      .filter((p) => /[\p{L}]{2}/u.test(p));
    left.push(...parts);
  }
  const [name = "", ...more] = left;
  person.name = name === name.toUpperCase() ? calm(name) : name;
  const short = more.filter((p) => p.length < 70);
  const place = short.find(
    (p, i) => /,|^\p{Lu}[\p{L}\s'-]+$/u.test(p) && !roleish(p) && (i > 0 || /,/.test(p)),
  );
  person.place = place ?? "";
  person.headline = short.find((p) => p !== place) ?? "";
  const [site, profile] = [
    webs.find((w) => !/linkedin|github|gitlab/i.test(w)),
    webs.find((w) => /linkedin|github|gitlab/i.test(w)),
  ];
  person.site = site ?? "";
  person.profile = profile ?? webs.find((w) => w !== site) ?? "";
  const text = more.filter((p) => p !== place && p !== person.headline).join(" ");
  return { person, rest: text.length > 60 ? [newSection("summary", { text })] : [] };
}
const calm = (s: string) => s.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, (c) => c.toUpperCase());

function readSection(kind: string, name: string, lines: readonly ReadLine[]): Section {
  const shape = KINDS[kind]!.shape;
  const title = name === name.toUpperCase() ? sentence(name) : name.replace(/:$/, "");
  const text = (sep: string) => lines.map((l) => l.text.replace(BULLET, "")).join(sep);
  if (shape === "text") return newSection(kind, { title, text: text(" ") });
  if (shape === "groups") return newSection(kind, { title, groups: readGroups(lines) });
  return newSection(kind, { title, entries: readEntries(lines) });
}
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

function readGroups(lines: readonly ReadLine[]): Group[] {
  const groups: { label: string; items: string }[] = [];
  for (const { text } of lines) {
    const t = text.replace(BULLET, "");
    const named = /^([^:,]{2,40}):\s*(.*)$/.exec(t);
    const last = groups.at(-1);
    if (named) groups.push({ label: named[1]!, items: named[2]! });
    // a line that runs on, or one skill on each
    else if (last)
      last.items +=
        /[,-]$/.test(last.items) || (last.label && !BULLET.test(text)) ? ` ${t}` : `, ${t}`;
    else groups.push({ label: "", items: t });
  }
  return groups.map((g) => Group.parse({ ...g, id: newId() }));
}

const bare = (s: string) => s.replace(/^[\s|·,–-]+|[\s|·,–-]+$/g, "");

type Draft = { heads: string[]; when: RegExpExecArray | null; points: string[]; text: string[] };
function readEntries(lines: readonly ReadLine[]): Entry[] {
  const drafts: Draft[] = [];
  let open = false;
  lines.forEach((line, i) => {
    const { text } = line;
    const last = drafts.at(-1);
    if (BULLET.test(text)) {
      const point = text.replace(BULLET, "");
      if (last) last.points.push(point);
      else drafts.push({ heads: [], when: null, points: [point], text: [] });
      open = false;
      return;
    }
    const when = DATES.exec(text);
    const before = lines[i - 1]?.text ?? "";
    const runsOn =
      last && !open && !when && !line.big && (/^[\p{Ll}\d(]/u.test(text) || before.length > 75);
    if (runsOn) {
      const list = last.points.length ? last.points : last.text;
      list.push(`${list.pop() ?? ""} ${text}`.trim());
      return;
    }
    const head = when ? bare(text.replace(when[0], " ")) : text;
    // a second date, or a title after the points of the one before, begins another one.
    // so does a line between two that have dates
    const next = lines[i + 1]?.text ?? "";
    const between = last?.when && last.heads.length > 1 && !BULLET.test(next) && DATES.test(next);
    if (!last || !open || (when && last.when) || (!when && between)) {
      drafts.push({ heads: head ? [head] : [], when, points: [], text: [] });
      open = true;
      return;
    }
    last.when ??= when;
    if (!head) return;
    if (last.heads.length < 2 && head.length < 110) last.heads.push(head);
    else last.text.push(head);
  });
  return drafts.map(entryOf);
}

function entryOf({ heads, when, points, text }: Draft): Entry {
  const parts = heads
    .flatMap((h) => h.split(/\s+[|·–—]\s+|\s+at\s+(?=\p{Lu})|,\s+(?=\p{Lu})/u))
    .map((p) => p.trim())
    .filter(Boolean);
  let [title = "", place = "", ...rest] = parts;
  // the place comes first in some
  if (place && roleish(place) > roleish(title)) [title, place] = [place, title];
  else if (rest[0] && roleish(rest[0]) > Math.max(roleish(title), 0)) {
    [title, place, rest] = [rest[0], title, [place, ...rest.slice(1)]];
  }
  return newEntry({
    title,
    place,
    where: rest.join(", "),
    from: when?.[1] ?? "",
    to: when?.[2] ?? "",
    points,
    text: text.join(" "),
  });
}
