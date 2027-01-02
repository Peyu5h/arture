import { ART } from "../drawn";
import { pictures } from "../rendered";
import { concept } from "../src/concept";
import { SOLID } from "./solid";

// words we wrote ourselves for what no other set draws
export const OURS: [idea: string, tags: string[]][] = [
  ...[...SOLID.values()].flatMap(({ label, tags }): [string, string[]][] =>
    tags ? [[concept(label), tags.split(" ")]] : [],
  ),
  ...ART.map((a): [string, string[]] => [concept(a.name.replaceAll(" ", "-")), a.tags.split(" ")]),
  ...["solid", "backdrops"]
    .flatMap(pictures)
    .map((p): [string, string[]] => [concept(p.name), p.tags]),
];
