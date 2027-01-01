export const KINDS = ["doc", "sheet", "photo", "pdf", "video", "resume"] as const;
export type Kind = (typeof KINDS)[number];

// a filled file somebody begins from. what is in it is kept with its editor
export type Starter = {
  id: string;
  kind: Kind;
  title: string;
  note: string;
  // the shelf it stands on
  group: string;
  // what it cannot say about itself: what for, the occasion, who by, the mood, what is in it
  about: string;
};
// one line each: id | title | note | what for | occasion | who by | mood | what is in it
export const starters = (kind: Kind, groups: Record<string, string>): Starter[] =>
  Object.entries(groups).flatMap(([group, lines]) =>
    lines
      .trim()
      .split("\n")
      .map((line) => {
        const [id = "", title = "", note = "", ...about] = line.split("|").map((x) => x.trim());
        return { id, kind, title, note, group, about: about.join(" | ") };
      }),
  );
