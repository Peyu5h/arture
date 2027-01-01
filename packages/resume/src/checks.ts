import type { Ref } from "./cv";
import { DESIGN } from "./designs";
import { type Entry, period, type Resume, shown } from "./model";

// something to look at again. field says where in the form it is put right
export type Check = {
  id: string;
  must: boolean;
  text: string;
  ref?: Ref;
  point?: number;
  field?: string;
};

const WEAK =
  /^(responsible for|duties (included|were)|tasked with|worked (on|with|as)|helped( to| with)?|assisted( in| with)?|involved in|participated in|in charge of|i |my )/i;
const EMPTY =
  /\b(hard[- ]?working|team player|go[- ]getter|results?[- ](driven|oriented)|detail[- ]oriented|self[- ](starter|motivated)|synergy|think outside the box|dynamic|passionate|guru|ninja|rock ?star)\b/i;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

// months since year nought, or null for what is no date
export function monthOf(s: string, end = false, now = new Date()): number | null {
  if (/present|current|now|today|ongoing/i.test(s)) return now.getFullYear() * 12 + now.getMonth();
  const year = /(19|20)\d\d/.exec(s)?.[0];
  if (!year) return null;
  const named = MONTHS.findIndex((m) => s.toLowerCase().includes(m));
  const number = Number(/^(\d{1,2})[/.]/.exec(s)?.[1] ?? 0) - 1;
  const month = named >= 0 ? named : number >= 0 ? number : end ? 11 : 0;
  return Number(year) * 12 + month;
}

export function checks(r: Resume, pages = 1, now = new Date()): Check[] {
  const { person } = r;
  const parts = shown(r);
  const out: Check[] = [];
  const need = (field: string, text: string) => out.push({ id: field, must: true, text, field });
  if (!person.name) need("name", "Your name is missing");
  if (!person.email) need("email", "There is no email address to answer to");
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email))
    need("email", "The email address does not look complete");
  if (!person.phone)
    out.push({
      id: "phone",
      must: false,
      text: "Many employers call. Add a phone number",
      field: "phone",
    });
  if (!parts.some((s) => s.kind === "work" || s.kind === "education" || s.kind === "projects"))
    out.push({ id: "parts", must: true, text: "Add a job, a school or a project" });
  if (DESIGN[r.look.design].side)
    out.push({
      id: "columns",
      must: false,
      text: "This design has two columns, which some programs read in the wrong order. Use one with a single column for online forms",
    });
  if (pages > 2 && r.look.design !== "academic")
    out.push({
      id: "pages",
      must: false,
      text: `${pages} pages is long. Most people read one or two`,
    });

  for (const s of parts) {
    const ref = { section: s.id };
    if (s.kind === "summary") {
      const words = s.text.trim().split(/\s+/).length;
      if (words > 70)
        out.push({
          id: `${s.id}:long`,
          must: false,
          ref,
          text: `The summary has ${words} words. Three sentences are enough`,
        });
      const empty = EMPTY.exec(s.text)?.[0];
      if (empty)
        out.push({
          id: `${s.id}:empty`,
          must: false,
          ref,
          text: `"${empty}" is on most resumes. Show it with something you did`,
        });
    }
    for (const e of s.entries) out.push(...ofEntry(s.id, s.kind, e));
  }
  const work = parts.filter((s) => s.kind === "work");
  for (const s of work) out.push(...gaps(s.id, s.entries, now));
  const points = work.flatMap((s) => s.entries.flatMap((e) => e.points.filter((p) => p.trim())));
  const counted = points.filter((p) => /\d/.test(p)).length;
  if (points.length > 2 && counted / points.length < 0.3)
    out.push({
      id: "numbers",
      must: false,
      text: `${counted} of ${points.length} points under your jobs have a number. How many, how much, how often?`,
    });
  return out.sort((a, b) => Number(b.must) - Number(a.must));
}

function ofEntry(section: string, kind: string, e: Entry): Check[] {
  const ref = { section, item: e.id };
  const name = e.title || e.place;
  const out: Check[] = [];
  const say = (id: string, text: string, more: Partial<Check> = {}) =>
    out.push({ id: `${e.id}:${id}`, must: false, text, ref, ...more });
  if (!e.title) say("title", `What were you at ${name}?`, { field: "title" });
  if (kind === "work" || kind === "education") {
    if (!period(e)) say("when", `${name} has no dates`, { field: "from", must: kind === "work" });
  }
  if (kind === "work" && !e.points.some((p) => p.trim()) && !e.text.trim())
    say("points", `Say what you did as ${name}`, { field: "points" });
  const [from, to] = [monthOf(e.from), monthOf(e.to, true)];
  if (from !== null && to !== null && to < from)
    say("order", `${name} ends before it begins`, { field: "to", must: true });
  e.points.forEach((p, point) => {
    const weak = WEAK.exec(p.trim())?.[0].trim();
    if (weak) say(`weak${point}`, `Begin with what you did, not with "${weak}"`, { point });
    else if (p.length > 220)
      say(`long${point}`, "A long point. Two lines are easier to read", { point });
    const empty = EMPTY.exec(p)?.[0];
    if (empty) say(`empty${point}`, `"${empty}" says little. Show it with a result`, { point });
  });
  return out;
}

// a year or more between two jobs is something people ask about
function gaps(section: string, entries: readonly Entry[], now: Date): Check[] {
  const spans = entries
    .flatMap((e) => {
      const from = monthOf(e.from, false, now);
      const to = monthOf(e.to || e.from, true, now);
      return from === null || to === null ? [] : [{ e, from, to }];
    })
    .sort((a, b) => a.from - b.from);
  let end = spans[0]?.to ?? 0;
  return spans.flatMap(({ e, from, to }) => {
    const months = from - end - 1;
    end = Math.max(end, to);
    if (months < 12) return [];
    return [
      {
        id: `${e.id}:gap`,
        must: false,
        ref: { section, item: e.id },
        text: `${Math.round(months / 12) === 1 ? "About a year" : `About ${Math.round(months / 12)} years`} before ${e.title || e.place} are not accounted for. A line on it saves a question`,
      },
    ];
  });
}
