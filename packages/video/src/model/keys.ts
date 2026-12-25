import type { Clip, Ease, Key } from "./schema";

export type Prop = "x" | "y" | "scale" | "rotation" | "opacity" | "volume";
export type Keys = { [P in Prop]?: Key[] | undefined };
type Values = { [P in Prop]?: number };

const EASES: Record<Ease, (t: number) => number> = {
  linear: (t) => t,
  in: (t) => t ** 3,
  out: (t) => 1 - (1 - t) ** 3,
  "in-out": (t) => (t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3),
  hold: () => 0,
};
export const ease = (kind: Ease, t: number) => EASES[kind](t);

const listOf = (c: Clip, prop: Prop) => (c.keys as Keys | undefined)?.[prop];
const plain = (c: Clip, prop: Prop) => (c as Values)[prop] ?? 0;

// a property at a moment counted from the clip's start, which may fall between frames
export function valueAt(c: Clip, prop: Prop, at: number) {
  const list = listOf(c, prop);
  if (!list) return plain(c, prop);
  const i = list.findIndex((k) => k.at > at);
  const [a, b] = [list[i - 1], list[i]];
  if (!a) return (b ?? list.at(-1)!).value;
  return a.value + (b!.value - a.value) * ease(a.ease, (at - a.at) / (b!.at - a.at));
}

// a clip as it stands at one moment, without its keys
export function settled<C extends Clip>(c: C, at: number): C {
  const now = Object.keys(c.keys ?? {}).map((p) => [p, valueAt(c, p as Prop, at)]);
  return { ...c, ...Object.fromEntries(now), keys: undefined };
}

const each = (keys: Keys, fn: (list: Key[], prop: Prop) => Key[] | null): Keys | undefined => {
  const next = (Object.entries(keys) as [Prop, Key[]][]).flatMap(([p, list]) => {
    const l = fn(list, p);
    return l?.length ? [[p, l] as const] : [];
  });
  return next.length ? Object.fromEntries(next) : undefined;
};

function put(list: Key[], at: number, value: number): Key[] {
  const before = list.filter((k) => k.at <= at).at(-1);
  const key = { at, value, ease: before?.ease ?? "linear" };
  return [...list.filter((k) => k.at < at), key, ...list.filter((k) => k.at > at)];
}

// a change of values as it should be written: what has keys gets one at `at` instead
export function keyed(c: Clip, props: Partial<Clip>, at: number): Partial<Clip> {
  if ("keys" in props) return props;
  const next: Partial<Clip> & Values = { ...props };
  let keys = c.keys as Keys | undefined;
  for (const prop of Object.keys(props) as Prop[]) {
    const list = keys?.[prop];
    if (!list) continue;
    keys = { ...keys, [prop]: put(list, at, next[prop]!) };
    delete next[prop];
  }
  return keys === c.keys ? props : ({ ...next, keys } as Partial<Clip>);
}

export const keyAt = (c: Clip, prop: Prop, at: number) => listOf(c, prop)?.find((k) => k.at === at);

// adds a key holding the value there now, or takes the key there away
export function toggled(c: Clip, prop: Prop, at: number): Partial<Clip> {
  const list = listOf(c, prop) ?? [];
  const value = valueAt(c, prop, at);
  const next = keyAt(c, prop, at) ? list.filter((k) => k.at !== at) : put(list, at, value);
  if (next.length) return { keys: { ...c.keys, [prop]: next } } as Partial<Clip>;
  // the last one leaves its value behind
  const keys = each({ ...c.keys }, (l, p) => (p === prop ? null : l));
  return { keys: keys ?? null, [prop]: value } as Partial<Clip>;
}

// every time a clip has a key, once each
export const keyTimes = (c: Clip) =>
  [...new Set(Object.values((c.keys ?? {}) as Keys).flatMap((l) => l!.map((k) => k.at)))].sort(
    (a, b) => a - b,
  );

// all the keys at one time, moved to another, eased another way or taken away
export function retimed(c: Clip, from: number, to: number): Partial<Clip> {
  const move = (l: Key[]) => {
    const k = l.find((x) => x.at === from);
    if (!k || from === to) return l;
    return [...l.filter((x) => x !== k && x.at !== to), { ...k, at: to }].sort(
      (a, b) => a.at - b.at,
    );
  };
  return { keys: each({ ...c.keys }, move) } as Partial<Clip>;
}
export const eased = (c: Clip, at: number, kind: Ease) =>
  ({
    keys: each({ ...c.keys }, (l) => l.map((k) => (k.at === at ? { ...k, ease: kind } : k))),
  }) as Partial<Clip>;
export function unkeyed(c: Clip, at: number) {
  let out: Partial<Clip> = {};
  for (const prop of Object.keys(c.keys ?? {}) as Prop[])
    if (keyAt(c, prop, at))
      out = { ...out, ...toggled({ ...c, ...out } as Clip, prop, at) } as Partial<Clip>;
  return out;
}

// the same moments counted from a start that moved
export const shiftKeys = <K extends Keys | undefined>(keys: K, by: number) =>
  (keys && by ? each(keys, (l) => l.map((k) => ({ ...k, at: k.at + by }))) : keys) as K;

// the same motion over a clip that got longer or shorter
export const stretchKeys = <K extends Keys | undefined>(keys: K, by: number) =>
  (keys && each(keys, (l) => l.map((k) => ({ ...k, at: Math.round(k.at * by) })))) as K;

// the part of a clip's motion between two moments, for a half of a split. One key past either
// side stays where the motion runs through it, and what no longer moves goes back to a value
export function keysWithin(c: Clip, from: number, dur: number): Partial<Clip> {
  if (!c.keys) return {};
  const still: Values = {};
  const keys = each(shiftKeys(c.keys as Keys, -from), (l, prop) => {
    const inside = l.filter((k) => k.at >= 0 && k.at < dur);
    const before = inside[0]?.at === 0 ? undefined : l.filter((k) => k.at < 0).at(-1);
    const after = l.find((k) => k.at >= dur);
    if (inside.length || (before && after && before.ease !== "hold"))
      return [before, ...inside, after].filter((k) => k !== undefined);
    still[prop] = (before ?? after)!.value;
    return null;
  });
  return { keys, ...still } as Partial<Clip>;
}
