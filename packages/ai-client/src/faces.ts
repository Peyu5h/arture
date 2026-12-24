// every latin family the canvas can draw and what it is good for; the web catalogue has the files
// (tests/editor/faces.test.ts keeps the two in step)
export const FACES = [
  { family: "Anton", feel: "tall heavy poster caps", one: true },
  { family: "Bebas Neue", feel: "condensed caps", one: true },
  { family: "Big Shoulders Display", feel: "industrial condensed, 100-900" },
  { family: "Archivo Black", feel: "blunt wide black", one: true },
  { family: "Unbounded", feel: "round futuristic, 200-900" },
  { family: "Syne", feel: "artful extra wide at 800" },
  { family: "Bricolage Grotesque", feel: "quirky grotesque, 200-800" },
  { family: "Space Grotesk", feel: "techy grotesque" },
  { family: "Geist", feel: "neutral swiss, 100-900" },
  { family: "Inter", feel: "neutral ui" },
  { family: "Archivo", feel: "sturdy grotesque, 100-900" },
  { family: "Outfit", feel: "geometric" },
  { family: "Manrope", feel: "soft geometric" },
  { family: "DM Sans", feel: "friendly geometric" },
  { family: "Plus Jakarta Sans", feel: "fresh geometric" },
  { family: "Work Sans", feel: "plain grotesque" },
  { family: "Figtree", feel: "clean friendly" },
  { family: "Instrument Serif", feel: "elegant condensed serif, has italic", one: true },
  { family: "Playfair Display", feel: "high contrast fashion serif" },
  { family: "DM Serif Display", feel: "bold editorial serif", one: true },
  { family: "Abril Fatface", feel: "fat didone", one: true },
  { family: "Fraunces", feel: "soft wonky serif, 100-900, has italic" },
  { family: "Cormorant Garamond", feel: "light luxurious serif" },
  { family: "EB Garamond", feel: "classic book serif" },
  { family: "Newsreader", feel: "news serif" },
  { family: "Lora", feel: "calm serif" },
  { family: "Libre Baskerville", feel: "traditional serif" },
  { family: "Permanent Marker", feel: "marker scrawl", one: true },
  { family: "Caveat", feel: "quick handwriting" },
  { family: "Shadows Into Light", feel: "neat handwriting", one: true },
  { family: "Pacifico", feel: "retro brush script", one: true },
  { family: "Dancing Script", feel: "formal script" },
  { family: "Space Mono", feel: "quirky mono" },
  { family: "JetBrains Mono", feel: "technical mono" },
  { family: "IBM Plex Mono", feel: "sober mono" },
] as const satisfies readonly { family: string; feel: string; one?: true }[];

// drawn in a single weight: asking for bold makes the browser smear the letters together
export const ONE_WEIGHT: ReadonlySet<string> = new Set(
  FACES.filter((f) => "one" in f).map((f) => f.family),
);
