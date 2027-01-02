import type { Template } from "../types";
import { ASIA } from "./asia";
import { nextDay } from "./days";
import { INDIA } from "./india";
import { CHINA, SOUTH_ASIA, VIETNAM, WORLD } from "./world";

const ALL = [...INDIA, ...WORLD, ...CHINA, ...ASIA, ...VIETNAM, ...SOUTH_ASIA];

// one poster of each festival, the soonest first, then a second of each, and so on
function byDay(list: Template[], today: Date) {
  const days = new Map<string, Template[]>();
  for (const t of list) days.set(t.wish!.day, [...(days.get(t.wish!.day) ?? []), t]);
  const soon = [...days.keys()].sort((a, b) => nextDay(a, today) - nextDay(b, today));
  const most = Math.max(...[...days.values()].map((d) => d.length));
  return Array.from({ length: most }, (_, i) =>
    soon.flatMap((day) => days.get(day)!.slice(i, i + 1)),
  ).flat();
}

// the festival posters in the order a day calls for: three of India's, then one from elsewhere
export function wishesOn(today: Date): Template[] {
  const [home, away] = [
    byDay(
      ALL.filter((t) => t.wish!.where.includes("India")),
      today,
    ),
    byDay(
      ALL.filter((t) => !t.wish!.where.includes("India")),
      today,
    ),
  ];
  const rounds = Math.ceil(Math.max(home.length / 3, away.length));
  return Array.from({ length: rounds }, (_, i) => [
    ...home.slice(i * 3, i * 3 + 3),
    ...away.slice(i, i + 1),
  ]).flat();
}
