import { Calendar, Clapperboard, FilePlus2, FileText, Frame, type LucideIcon } from "lucide-react";
import type { LocalDoc } from "@/lib/local-docs";

export type Row = {
  id: string;
  label: string;
  hint?: string;
  Icon: LucideIcon;
  run: () => void;
};

const DAYS = { Today: 0, Tomorrow: 1, Yesterday: -1 };
const LIMIT = 6;

const day = (from: Date, by: number, long: boolean) => {
  const d = new Date(from);
  d.setDate(d.getDate() + by);
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: long ? "long" : "short",
    ...(long && { year: "numeric" }),
  });
};

export const iconOf = (d: LocalDoc) =>
  d.kind === "video" ? Clapperboard : d.kind ? FileText : Frame;

// what can be named in the middle of a line: other pages, days, and a page that is not there yet
export function pageRows(
  docs: readonly LocalDoc[],
  query: string,
  act: { link: (d: LocalDoc) => void; say: (text: string) => void; make: (title: string) => void },
  now = new Date(),
): Row[] {
  const q = query.trim().toLowerCase();
  const starts = (s: string) => s.toLowerCase().startsWith(q);
  const hits = docs.filter((d) => d.title.toLowerCase().includes(q));
  const found = [...hits.filter((d) => starts(d.title)), ...hits.filter((d) => !starts(d.title))];
  return [
    ...found.slice(0, LIMIT).map((d) => ({
      id: d.id,
      label: d.title,
      Icon: iconOf(d),
      run: () => act.link(d),
    })),
    ...Object.entries(DAYS)
      .filter(([label]) => starts(label))
      .map(([label, by]) => ({
        id: label,
        label,
        hint: day(now, by, false),
        Icon: Calendar,
        run: () => act.say(day(now, by, true)),
      })),
    ...(q
      ? [
          {
            id: "new",
            label: `New page "${query.trim()}"`,
            Icon: FilePlus2,
            run: () => act.make(query.trim()),
          },
        ]
      : []),
  ];
}
