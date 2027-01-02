import { RENDERED } from "../data/rendered.gen.ts";
import { BACKDROPS, FORMS, ICONS } from "./words.ts";

// our own pictures with real light on them, made by scripts/studio. the generated list has a row
// for each file in art/rendered/<set>
export const FINISHES = ["glossy", "chrome", "glassy", "holographic"] as const;
export const PICTURE_USES = ["3d object", "3d shape", "background gradient"] as const;
type Use = (typeof PICTURE_USES)[number];
export type Picture = {
  name: string;
  // what it is a picture of, whatever its finish
  thing: string;
  tags: string[];
  use: Use;
  w: number;
  h: number;
  // the colour it was rendered in, where that can be changed
  from: string | undefined;
};

const named = (words: [string, string][], use: Use) =>
  words.map(([thing, tags]) => [thing.replaceAll(" ", "-"), { thing, tags, use }] as const);
const ABOUT = new Map([
  ...named(ICONS, "3d object"),
  ...named(FORMS, "3d shape"),
  ...named(BACKDROPS, "background gradient"),
]);

export const pictures = (set: string): Picture[] =>
  RENDERED.flatMap(([of, slug, finish, w, h, from]) => {
    if (of !== set) return [];
    const { thing, tags, use } = ABOUT.get(slug)!;
    const name = finish ? `${slug}-${finish}` : slug;
    return [{ name, thing, tags: tags.split(" "), use, w, h, from: from || undefined }];
  });
