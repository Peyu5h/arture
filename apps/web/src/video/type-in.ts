import { type Cut, captionText, usualStyle } from "@arture/video";

// every text in an edit with the typeface it is set in
export const typeIn = (cut: Cut) =>
  cut.tracks.flatMap((t) => {
    const said = t.clips.flatMap((c) => (c.type === "caption" ? captionText(c) : [])).join(" ");
    const { font, weight } = t.style ?? usualStyle(cut.project);
    return [
      ...t.clips.flatMap((c) => (c.type === "text" ? c : [])),
      // capitals too, since one of the looks is set in them
      ...(said ? [{ font, weight, text: said + said.toLocaleUpperCase() }] : []),
    ];
  });
