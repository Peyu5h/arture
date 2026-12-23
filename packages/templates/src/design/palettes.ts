// colour themes by role. bg is the page, surface a card or band on it, ink the main text,
// muted secondary text, accent the one signal colour, pop a rare second accent.
// tests hold every palette to contrast: ink and muted on bg and surface, accent on bg
export type Palette = {
  id: string;
  name: string;
  tags: readonly string[];
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  pop: string;
};

const p = (
  id: string,
  name: string,
  tags: string,
  [bg, surface, ink, muted, accent, pop]: [string, string, string, string, string, string],
): Palette => ({ id, name, tags: tags.split(" "), bg, surface, ink, muted, accent, pop });

export const PALETTES: readonly Palette[] = [
  p("paper-vermilion", "Paper and vermilion", "editorial warm minimal", [
    "#f6f1e7",
    "#ebe3d3",
    "#1f1d1a",
    "#5f5a50",
    "#c8381c",
    "#1f4d3a",
  ]),
  p("ink-lime", "Ink and lime", "bold tech launch dark", [
    "#121212",
    "#1f1f1f",
    "#f4f4ef",
    "#b4b4ab",
    "#d4f53c",
    "#ff5a36",
  ]),
  p("swiss-red", "Swiss red", "bold editorial print event", [
    "#ffffff",
    "#f1f1f1",
    "#111111",
    "#555555",
    "#e30613",
    "#111111",
  ]),
  p("night-navy", "Night navy", "corporate civic calm dark", [
    "#14213d",
    "#1f3157",
    "#fdf8ef",
    "#c3cad8",
    "#f5a623",
    "#4fc3a1",
  ]),
  p("sage-linen", "Sage and linen", "calm wellness organic minimal", [
    "#eef0e6",
    "#dfe4d2",
    "#24301f",
    "#55614c",
    "#4f7a3a",
    "#c86b3c",
  ]),
  p("blush-plum", "Blush and plum", "soft pastel beauty wedding", [
    "#fbeef0",
    "#f3dbe0",
    "#3b1830",
    "#734a63",
    "#a8326e",
    "#d99a3d",
  ]),
  p("powder-sky", "Powder sky", "pastel education kids fresh", [
    "#eaf3fb",
    "#d5e7f6",
    "#142c45",
    "#466079",
    "#2a6fdb",
    "#ffc83d",
  ]),
  p("butter-cocoa", "Butter and cocoa", "food cafe warm playful", [
    "#fff3c4",
    "#ffe58a",
    "#3a1d0b",
    "#6b4126",
    "#d1362f",
    "#2f7a4a",
  ]),
  p("teal-coral", "Teal and coral", "fresh travel summer", [
    "#0f5e63",
    "#0a4a4e",
    "#ffffff",
    "#cfe7e5",
    "#ffb39e",
    "#ffd28a",
  ]),
  p("riso-pink", "Riso pink and blue", "retro print gig zine", [
    "#f7efe2",
    "#f0e2cc",
    "#1d2a6b",
    "#4d5a92",
    "#e8457a",
    "#1d2a6b",
  ]),
  p("seventies", "Seventies", "retro warm music vintage", [
    "#f3e3c3",
    "#ead2a4",
    "#3a2416",
    "#6c4a30",
    "#c5541f",
    "#2f6b5e",
  ]),
  p("mono", "Monochrome", "minimal corporate editorial", [
    "#fafafa",
    "#eeeeee",
    "#111111",
    "#5c5c5c",
    "#111111",
    "#8a8a8a",
  ]),
  p("forest-gold", "Forest and gold", "luxury wedding formal invitation", [
    "#163a2e",
    "#1f4a3b",
    "#f6efdc",
    "#c9d3c3",
    "#e0b85a",
    "#f6efdc",
  ]),
  p("midnight-emerald", "Midnight and emerald", "eid ramzan night formal", [
    "#0d1b2a",
    "#15283d",
    "#f4efe2",
    "#b9c2cc",
    "#3ccf91",
    "#e7c35a",
  ]),
  p("diwali-maroon", "Maroon and gold", "diwali festive traditional sweets", [
    "#5b0f1f",
    "#741628",
    "#fff3dc",
    "#f0c9a8",
    "#ffb627",
    "#ff7a1a",
  ]),
  p("marigold", "Marigold", "festive pongal sankranti haldi bright", [
    "#fff1d6",
    "#ffe0a3",
    "#4a1c0c",
    "#7a3f1d",
    "#b85400",
    "#2f7a3a",
  ]),
  p("holi-gulal", "Festival brights", "holi playful colourful party", [
    "#fff7fb",
    "#ffe3f1",
    "#2a1033",
    "#5d3a66",
    "#d6247a",
    "#00a7a0",
  ]),
  p("kasavu", "Cream and gold", "onam kerala traditional calm", [
    "#fbf6ea",
    "#f1e6c8",
    "#2b2414",
    "#5c5136",
    "#8a6a00",
    "#1f7a5c",
  ]),
  p("tiffin-leaf", "Banana leaf", "food south indian menu fresh", [
    "#f4ecd8",
    "#e9dcbc",
    "#1e4a2a",
    "#3f5c46",
    "#b23a1e",
    "#4f8a3c",
  ]),
  p("civic-white", "Civic white", "civic election neutral public notice", [
    "#ffffff",
    "#f2f4f7",
    "#14213d",
    "#4a5568",
    "#1f6feb",
    "#0f8a5f",
  ]),
  p("chalk-board", "Chalkboard", "menu cafe dark handwritten", [
    "#23282b",
    "#2f3539",
    "#f2efe6",
    "#bdbab0",
    "#f3c654",
    "#ef8a6b",
  ]),
  p("terracotta", "Terracotta", "earthy craft home decor", [
    "#f2e6dc",
    "#e6d2c1",
    "#3b2219",
    "#6e4a3a",
    "#b4532a",
    "#4d6b57",
  ]),
  p("electric", "Electric", "sale loud youth sports", [
    "#1a1aff",
    "#2d2dff",
    "#ffffff",
    "#d2d2ff",
    "#ffe600",
    "#ff4d8d",
  ]),
  p("cream-indigo", "Cream and indigo", "classic print textile craft", [
    "#f8f3e6",
    "#efe5cc",
    "#1b2a5c",
    "#4a5580",
    "#c0392b",
    "#d99a3d",
  ]),
];

export const palette = (id: string) => PALETTES.find((x) => x.id === id);
