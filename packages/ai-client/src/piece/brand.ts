import type { BrandKit } from "@arture/schema";
import type { PieceBrief } from "./brief";

// the id their logo is placed by
export const LOGO = "brand-logo";

export function brandPrompt({ name, colors, heading, body, logo }: BrandKit) {
  const face = (f: BrandKit["body"]) => `${f.family} at weight ${f.weight}`;
  return `THEIR BRAND${name ? `, ${JSON.stringify(name)}` : ""}. Keep to it unless the request says otherwise; where a guide or a look names other colours or typefaces, the brand wins.
Colours, the main one first: ${colors.join(", ")}. Ground, words and shapes are in these, their tints and shades, white and near black. No other hue outside a photo.
Titles in ${face(heading)}, everything else in ${face(body)}.
${
  logo
    ? `Their logo is asset "photo:${LOGO}", ${logo.w} by ${logo.h}: once, whole, small, on a ground it can be told from, never redrawn, recoloured or covered.`
    : "They gave no logo, so there is none in the design."
}`;
}

// what somebody makes for their family is not in the colours of their company
const PRIVATE: readonly (PieceBrief["kind"] | undefined)[] = ["wedding", "birthday", "resume"];
export const wantsBrand = (
  { auto }: Pick<BrandKit, "auto">,
  text: string,
  kind: PieceBrief["kind"] | undefined,
  // nothing on the page yet, and no design of ours to begin from
  fresh: boolean,
) => /\bbrand/i.test(text) || (auto && fresh && !PRIVATE.includes(kind));
