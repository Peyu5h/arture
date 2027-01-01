import { type Entry, PERSON, period, type Resume, type Section } from "@arture/resume";

const MOST = 24_000;

const entry = (e: Entry) => {
  const head = [
    e.title || "(no title)",
    e.place && `at ${e.place}`,
    e.where,
    period(e) || "no dates",
    e.link,
    e.hidden && "off the page",
  ];
  return [
    `  [${e.id}] ${head.filter(Boolean).join(" | ")}`,
    ...(e.text ? [`    ${e.text}`] : []),
    ...e.points.map((p, i) => `    ${i + 1}. ${p}`),
  ].join("\n");
};
const part = (s: Section) =>
  [
    `[${s.id}] ${s.kind}: ${s.title}${s.hidden ? " (off the page)" : ""}`,
    ...(s.text ? [`  ${s.text}`] : []),
    ...s.entries.map(entry),
    ...s.groups.map((g) => `  [${g.id}] ${g.label || "(no label)"}: ${g.items}`),
  ].join("\n");

// the resume for the agent, every part and item with its id
export function told({ person, sections, look }: Resume, pages: number, job: string): string {
  const about = PERSON.map((k) => `${k}: ${person[k] || "(missing)"}`).join("\n");
  const body = sections.map(part).join("\n").slice(0, MOST);
  return [
    `design: ${look.design}, ${pages} ${pages === 1 ? "page" : "pages"}${look.onePage ? ", kept to one page" : ""}`,
    about,
    body || "(no parts yet)",
    job && `The job they are after, in its own words:\n${job.slice(0, 8000)}`,
  ]
    .filter(Boolean)
    .join("\n");
}
