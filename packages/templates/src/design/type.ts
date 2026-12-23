// tested type pairings. display sets headlines, text sets everything else; an indian
// pairing names its script and a latin face for english lines, so a design never leans on
// one family for both. sizes are fractions of the page's short side (see SCALE)
export type Face = { family: string; weight: number };
export type Pairing = {
  id: string;
  name: string;
  tags: readonly string[];
  script:
    | "latin"
    | "devanagari"
    | "tamil"
    | "telugu"
    | "kannada"
    | "malayalam"
    | "bengali"
    | "gujarati"
    | "gurmukhi";
  display: Face;
  text: Face;
  latin?: Face;
  upper?: boolean;
};

const f = (family: string, weight = 400): Face => ({ family, weight });
const pair = (
  id: string,
  name: string,
  tags: string,
  script: Pairing["script"],
  display: Face,
  text: Face,
  extra: Partial<Pick<Pairing, "latin" | "upper">> = {},
): Pairing => ({ id, name, tags: tags.split(" "), script, display, text, ...extra });

// a modular scale: display is the hero line, caption the smallest anything may be
export const SCALE = {
  display: 0.12,
  title: 0.075,
  heading: 0.05,
  body: 0.032,
  caption: 0.024,
} as const;

export const PAIRINGS: readonly Pairing[] = [
  pair(
    "editorial",
    "Editorial serif",
    "editorial calm minimal magazine",
    "latin",
    f("Instrument Serif"),
    f("Geist", 500),
  ),
  pair(
    "luxe",
    "Luxe contrast",
    "luxury fashion beauty formal",
    "latin",
    f("Playfair Display", 700),
    f("DM Sans"),
  ),
  pair(
    "wedding",
    "Wedding classic",
    "wedding invitation formal classic",
    "latin",
    f("Cormorant Garamond", 600),
    f("Lora"),
  ),
  pair(
    "news",
    "Newsroom",
    "editorial report serious print",
    "latin",
    f("DM Serif Display"),
    f("Newsreader"),
  ),
  pair(
    "poster",
    "Loud poster",
    "bold sale sports event loud",
    "latin",
    f("Anton"),
    f("Inter", 500),
    { upper: true },
  ),
  pair(
    "condensed",
    "Condensed modern",
    "bold fitness sports event",
    "latin",
    f("Bebas Neue"),
    f("Manrope", 500),
    { upper: true },
  ),
  pair(
    "retro",
    "Retro fat face",
    "retro vintage music cafe",
    "latin",
    f("Abril Fatface"),
    f("Work Sans"),
  ),
  pair(
    "grotesk",
    "Playful grotesk",
    "playful startup friendly launch",
    "latin",
    f("Bricolage Grotesque", 800),
    f("DM Sans"),
  ),
  pair(
    "brutal",
    "Brutal wide",
    "bold tech design experimental",
    "latin",
    f("Syne", 800),
    f("JetBrains Mono", 500),
    { upper: true },
  ),
  pair(
    "statement",
    "Statement round",
    "bold modern youth launch",
    "latin",
    f("Unbounded", 700),
    f("Plus Jakarta Sans", 500),
  ),
  pair(
    "tech",
    "Technical",
    "tech data developer minimal",
    "latin",
    f("Space Grotesk", 600),
    f("IBM Plex Mono"),
  ),
  pair(
    "friendly",
    "Friendly sans",
    "corporate education clean friendly",
    "latin",
    f("Outfit", 700),
    f("Figtree"),
  ),
  pair(
    "hand",
    "Handwritten note",
    "cafe casual personal playful",
    "latin",
    f("Caveat", 700),
    f("Inter"),
  ),
  pair(
    "script-cafe",
    "Cafe script",
    "cafe bakery food retro",
    "latin",
    f("Pacifico"),
    f("Work Sans", 500),
  ),
  pair(
    "hindi-festive",
    "Devanagari festive",
    "festive diwali sale friendly",
    "devanagari",
    f("Baloo 2", 700),
    f("Anek Devanagari", 500),
    { latin: f("Bricolage Grotesque", 700) },
  ),
  pair(
    "hindi-classic",
    "Devanagari classic",
    "wedding formal traditional invitation",
    "devanagari",
    f("Rozha One"),
    f("Tiro Devanagari Hindi"),
    { latin: f("Playfair Display", 600) },
  ),
  pair(
    "hindi-brush",
    "Devanagari brush",
    "bold rally poster festive",
    "devanagari",
    f("Yatra One"),
    f("Anek Devanagari", 500),
    { latin: f("Anton") },
  ),
  pair(
    "hindi-hand",
    "Devanagari handwritten",
    "casual cafe personal note",
    "devanagari",
    f("Kalam"),
    f("Tiro Devanagari Hindi"),
    { latin: f("Caveat", 600) },
  ),
  pair(
    "tamil-friendly",
    "Tamil friendly",
    "food menu festive",
    "tamil",
    f("Baloo Thambi 2", 700),
    f("Anek Tamil", 500),
    { latin: f("Geist", 500) },
  ),
  pair(
    "tamil-classic",
    "Tamil classic",
    "formal wedding invitation",
    "tamil",
    f("Anek Tamil", 800),
    f("Tiro Tamil"),
    { latin: f("Cormorant Garamond", 600) },
  ),
  pair(
    "tamil-hand",
    "Tamil handwritten",
    "casual personal greeting",
    "tamil",
    f("Kavivanar"),
    f("Anek Tamil", 500),
    { latin: f("Caveat", 600) },
  ),
  pair(
    "telugu-classic",
    "Telugu classic",
    "formal wedding festive",
    "telugu",
    f("Ramaraja"),
    f("Tiro Telugu"),
    { latin: f("Lora") },
  ),
  pair(
    "telugu-banner",
    "Telugu banner",
    "election civic bold banner",
    "telugu",
    f("Anek Telugu", 800),
    f("Baloo Tammudu 2", 600),
    { latin: f("Inter", 600) },
  ),
  pair(
    "kannada-classic",
    "Kannada classic",
    "formal civic notice",
    "kannada",
    f("Anek Kannada", 800),
    f("Tiro Kannada"),
    { latin: f("Newsreader") },
  ),
  pair(
    "malayalam-soft",
    "Malayalam soft",
    "calm festive onam",
    "malayalam",
    f("Baloo Chettan 2", 700),
    f("Manjari"),
    { latin: f("Fraunces", 500) },
  ),
  pair(
    "bengali-brush",
    "Bengali brush",
    "festive puja greeting",
    "bengali",
    f("Galada"),
    f("Anek Bangla", 500),
    { latin: f("Abril Fatface") },
  ),
  pair(
    "gujarati-warm",
    "Gujarati warm",
    "food shop festive",
    "gujarati",
    f("Baloo Bhai 2", 700),
    f("Rasa", 500),
    { latin: f("Work Sans", 500) },
  ),
  pair(
    "punjabi-bold",
    "Punjabi bold",
    "food dhaba festive",
    "gurmukhi",
    f("Baloo Paaji 2", 700),
    f("Anek Gurmukhi", 500),
    { latin: f("Archivo", 600) },
  ),
];

export const pairing = (id: string) => PAIRINGS.find((x) => x.id === id);
