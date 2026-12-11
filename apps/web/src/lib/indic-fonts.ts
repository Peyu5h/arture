// indian script families from fontsource (OFL): each ships a script file and a latin file,
// registered under one family with unicode ranges so the browser picks per character

const LATIN =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";

export const SCRIPTS = {
  devanagari: {
    sample: "नमस्ते",
    label: "Hindi, Marathi",
    test: /[ऀ-ॿ]/,
    range:
      "U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09",
  },
  tamil: {
    sample: "வணக்கம்",
    label: "Tamil",
    test: /[஀-௿]/,
    range: "U+0964-0965,U+0B82-0BFA,U+200C-200D,U+20B9,U+25CC",
  },
  telugu: {
    sample: "నమస్కారం",
    label: "Telugu",
    test: /[ఀ-౿]/,
    range: "U+0951-0952,U+0964-0965,U+0C00-0C7F,U+1CDA,U+1CF2,U+200C-200D,U+25CC",
  },
  kannada: {
    sample: "ನಮಸ್ಕಾರ",
    label: "Kannada",
    test: /[ಀ-೿]/,
    range:
      "U+0951-0952,U+0964-0965,U+0C80-0CF3,U+1CD0,U+1CD2-1CD3,U+1CDA,U+1CF2,U+1CF4,U+200C-200D,U+20B9,U+25CC,U+A830-A835",
  },
  malayalam: {
    sample: "നമസ്കാരം",
    label: "Malayalam",
    test: /[ഀ-ൿ]/,
    range:
      "U+0307,U+0323,U+0951-0952,U+0964-0965,U+0D00-0D7F,U+1CDA,U+1CF2,U+200C-200D,U+20B9,U+25CC,U+A830-A832",
  },
  bengali: {
    sample: "নমস্কার",
    label: "Bengali",
    test: /[ঀ-৿]/,
    range:
      "U+0951-0952,U+0964-0965,U+0980-09FE,U+1CD0,U+1CD2,U+1CD5-1CD6,U+1CD8,U+1CE1,U+1CEA,U+1CED,U+1CF2,U+1CF5-1CF7,U+200C-200D,U+20B9,U+25CC,U+A8F1",
  },
  gujarati: {
    sample: "નમસ્તે",
    label: "Gujarati",
    test: /[઀-૿]/,
    range: "U+0951-0952,U+0964-0965,U+0A80-0AFF,U+200C-200D,U+20B9,U+25CC,U+A830-A839",
  },
  gurmukhi: {
    sample: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ",
    label: "Punjabi",
    test: /[਀-੿]/,
    range: "U+0951-0952,U+0964-0965,U+0A01-0A76,U+200C-200D,U+20B9,U+25CC,U+262C,U+A830-A839",
  },
} as const;
export type Script = keyof typeof SCRIPTS;

export type IndicFace = { family: string; file: string; range: string };
export type IndicFont = { family: string; script: Script; display: boolean; faces: IndicFace[] };

const font = (family: string, slug: string, script: Script, display: boolean): IndicFont => ({
  family,
  script,
  display,
  faces: [
    { family, file: `ind-${slug}-${script}`, range: SCRIPTS[script].range },
    { family, file: `ind-${slug}-latin`, range: LATIN },
  ],
});

// baloo is rounded and friendly (menus, festivals); anek is firm and even (banners, body)
export const INDIC: readonly IndicFont[] = [
  font("Baloo 2", "baloo-2", "devanagari", true),
  font("Baloo Thambi 2", "baloo-thambi-2", "tamil", true),
  font("Baloo Tammudu 2", "baloo-tammudu-2", "telugu", true),
  font("Baloo Tamma 2", "baloo-tamma-2", "kannada", true),
  font("Baloo Chettan 2", "baloo-chettan-2", "malayalam", true),
  font("Baloo Da 2", "baloo-da-2", "bengali", true),
  font("Baloo Bhai 2", "baloo-bhai-2", "gujarati", true),
  font("Baloo Paaji 2", "baloo-paaji-2", "gurmukhi", true),
  font("Anek Devanagari", "anek-devanagari", "devanagari", false),
  font("Anek Tamil", "anek-tamil", "tamil", false),
  font("Anek Telugu", "anek-telugu", "telugu", false),
  font("Anek Kannada", "anek-kannada", "kannada", false),
  font("Anek Malayalam", "anek-malayalam", "malayalam", false),
  font("Anek Bangla", "anek-bangla", "bengali", false),
  font("Anek Gujarati", "anek-gujarati", "gujarati", false),
  font("Anek Gurmukhi", "anek-gurmukhi", "gurmukhi", false),
];

// the face that draws a script when a run's own font has no glyphs for it
export const SCRIPT_FALLBACK = Object.fromEntries(
  INDIC.filter((f) => !f.display).map((f) => [f.script, f.faces[0]!]),
) as Record<Script, IndicFace>;

// geist carries the rupee sign that most latin families lack
export const FALLBACK_FAMILIES = ["Geist", ...Object.values(SCRIPT_FALLBACK).map((f) => f.family)];

// the same chain for dom text (the editor overlay) as the canvas uses
export const fallbackCss = (family: string) =>
  [family, ...FALLBACK_FAMILIES].map((f) => `"${f}"`).join(", ");

export function scriptsIn(text: string) {
  return (Object.keys(SCRIPTS) as Script[]).filter((s) => SCRIPTS[s].test.test(text));
}
