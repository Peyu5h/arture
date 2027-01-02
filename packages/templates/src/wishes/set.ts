import type { Op } from "@arture/schema";
import type { Format, Look, Template } from "../types";

export type Page = Record<string, () => Op[]>;
export const SIZE: Partial<Record<Format, [w: number, h: number]>> = {
  square: [1080, 1080],
  portrait: [1080, 1350],
  story: [1080, 1920],
  banner: [1600, 900],
  a4: [1240, 1754],
};

const split = (list: string, at: string) =>
  list
    .split(at)
    .map((x) => x.trim())
    .filter(Boolean);
export const slugOf = (title: string) =>
  title
    .normalize("NFD")
    .replace(/đ/gi, "d")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// the posters drawn in one file, a line for each:
// its drawing | title | the day | size | look | languages on it | what it shows and other names
// where says which countries keep the day, and the title is also the address
export const set = (where: string, load: () => Promise<Page>, lines: string): Template[] =>
  split(lines, "\n").map((line) => {
    const [name, title, day, format, look, lang, words] = line.split("|").map((x) => x.trim()) as [
      ...[name: string, title: string, day: string, format: Format, look: Look],
      ...[lang: string, words: string],
    ];
    const [w, h] = SIZE[format]!;
    return {
      ...{ slug: slugOf(title), title, format, w, h, look },
      tags: ["festive", "wishes", ...split(words, " ")],
      wish: { day, where: split(where, ","), lang: split(lang, ",") },
      load: async () => ({ default: (await load())[name]!() }),
    };
  });
