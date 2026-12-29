export type Card = { id: string; want: number; height: number };

const GAP = 8;

// each card beside its words, pushed down where the one above needs the room. the chosen one
// stands exactly beside its own, and the ones above it make way
export function stack(cards: Card[], on: string | null): Map<string, number> {
  const out = new Map<string, number>();
  const at = cards.findIndex((c) => c.id === on);
  const down = (from: number, start: number) => {
    let free = start;
    for (const c of cards.slice(from)) {
      const y = Math.max(c.want, free);
      out.set(c.id, y);
      free = y + c.height + GAP;
    }
  };
  if (at < 0) {
    down(0, 0);
    return out;
  }
  down(at, 0);
  let edge = cards[at]!.want;
  for (const c of cards.slice(0, at).reverse()) {
    const y = Math.min(c.want, edge - GAP - c.height);
    out.set(c.id, y);
    edge = y;
  }
  // nothing leaves the page at its top
  const over = Math.min(0, ...out.values());
  if (over) down(0, 0);
  return out;
}
