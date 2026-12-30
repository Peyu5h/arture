// fonts that came with an opened file, each at an address in this tab. a file only holds the
// letters it uses, so a font of ours that is like it stands in for the others, and for the bold and
// the italic it may not have

export type Face = readonly [file: string, weight: string, style?: string, range?: string];
export type Like = { family: string; weight: 400 | 700; italic: boolean };
type Brought = { url: string; like: Like };

const BROUGHT = new Map<string, Brought>();
const MARK = / \(file \w+\)$/;

// a name no other font has, and the part of it that people know
export const broughtName = (name: string, mark: string) => `${name} (file ${mark})`;
export const fontLabel = (family: string) => family.replace(MARK, "");

export const bringFont = (family: string, font: Blob, like: Like) => {
  if (!BROUGHT.has(family)) BROUGHT.set(family, { url: URL.createObjectURL(font), like });
};
export const likeOf = (family: string) => BROUGHT.get(family)?.like;

// the font's own face goes last, since a browser asks the last one that fits first
export function broughtFaces(family: string, faces: (family: string) => readonly Face[]) {
  const hit = BROUGHT.get(family);
  if (!hit) return null;
  const { weight, italic, family: like } = hit.like;
  const own: Face = [hit.url, String(weight), italic ? "italic" : "normal"];
  return [...faces(like), own];
}

export function broughtFile(family: string, bold: boolean, italic: boolean) {
  const hit = BROUGHT.get(family);
  if (!hit || hit.like.italic !== italic || hit.like.weight > 400 !== bold) return null;
  return { url: hit.url, weight: String(hit.like.weight), italic };
}
