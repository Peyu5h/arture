import type { Template } from "@arture/templates";
import manifest from "./thumbs.json";

// fnv-1a over the template, so an edited template never shows an old picture
export function thumbHash(t: Template) {
  const s = JSON.stringify(t);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

// pictures made by scripts/thumbs.mjs; null means draw it in the browser
export function staticThumb(t: Template) {
  const h = (manifest as Record<string, string>)[t.slug];
  return h && h === thumbHash(t) ? `/thumbs/${t.slug}.webp?v=${h}` : null;
}
