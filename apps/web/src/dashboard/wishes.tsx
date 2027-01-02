import type { Card } from "@/components/cards";
import { Filter } from "@/editor/insert/heading";

const PARTS = {
  Festival: (c: Card) => (c.wish ? [c.wish.day] : []),
  Country: (c: Card) => c.wish?.where ?? [],
  Language: (c: Card) => c.wish?.lang ?? [],
  Style: (c: Card) => (c.wish ? [c.look[0]!.toUpperCase() + c.look.slice(1)] : []),
};
export type Picked = Partial<Record<keyof typeof PARTS, string>>;
const NAMES = Object.keys(PARTS) as (keyof typeof PARTS)[];

export const fits = (card: Card, picked: Picked, except?: string) =>
  NAMES.every((n) => n === except || !picked[n] || PARTS[n](card).includes(picked[n]));

// festival posters by festival, country, language and style. each list holds only what the others
// leave, so no choice comes back empty
export function WishFilters({
  cards,
  picked,
  onPick,
}: {
  cards: Card[];
  picked: Picked;
  onPick: (p: Picked) => void;
}) {
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {NAMES.map((name) => {
        const left = cards.filter((c) => fits(c, picked, name)).flatMap(PARTS[name]);
        const values = [...new Set(left)].sort();
        return (
          <Filter
            key={name}
            label={name}
            value={picked[name]}
            onChange={(v) => onPick({ ...picked, [name]: v })}
            options={[["", `Any ${name.toLowerCase()}`], ...values.map((v) => [v, v] as const)]}
          />
        );
      })}
    </div>
  );
}
