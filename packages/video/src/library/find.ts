interface Named {
  name: string;
  about: string;
  group: string;
}
const wordsIn = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

// what every typed word is found in, those that say it in their name first
export function find<T extends Named>(items: readonly T[], query: string): T[] {
  const asked = wordsIn(query);
  if (!asked.length) return [...items];
  const score = (item: T) => {
    const [name, group, about] = [item.name, item.group, item.about].map(wordsIn);
    let sum = 0;
    for (const q of asked) {
      // "quotes" finds a quote as well
      const near = (w: string) => w.startsWith(q) || (w.length > 3 && q.startsWith(w));
      const hit = name!.some(near) ? 4 : group!.some(near) ? 2 : about!.some(near) ? 1 : 0;
      if (!hit) return 0;
      sum += hit;
    }
    return sum;
  };
  return items
    .map((item) => ({ item, s: score(item) }))
    .filter((x) => x.s)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.item);
}
