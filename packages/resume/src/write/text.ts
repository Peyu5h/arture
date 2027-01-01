import { period, type Resume, reach, shown } from "../model";

// the words alone, top to bottom: what a program that reads resumes gets to see
export function textOf(r: Resume): string {
  const { name, headline } = r.person;
  const top = [name, headline, ...reach(r.person).map((c) => c.text)].filter(Boolean).join("\n");
  const parts = shown(r).map((s) => {
    const body =
      s.shape === "text"
        ? s.text.trim()
        : s.shape === "groups"
          ? s.groups.map((g) => [g.label, g.items.trim()].filter(Boolean).join(": ")).join("\n")
          : s.entries
              .map((e) =>
                [
                  [e.title, e.place, e.where].filter(Boolean).join(", "),
                  period(e),
                  e.text.trim(),
                  ...e.points.filter((p) => p.trim()).map((p) => `- ${p.trim()}`),
                ]
                  .filter(Boolean)
                  .join("\n"),
              )
              .join("\n\n");
    return `${s.title.toUpperCase()}\n${body}`;
  });
  return [top, ...parts].filter(Boolean).join("\n\n");
}
