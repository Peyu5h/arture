// families for scripts other than latin, from fontsource (OFL): each ships a script file and a
// latin file, registered under one family with unicode ranges so the browser picks per character.
// chinese and korean come in cuts instead (world-fonts.ts)
import { CUT_FONTS } from "./world-fonts";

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
  arabic: {
    sample: "سلام",
    label: "Urdu, Arabic",
    test: /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/,
    range: "U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200F,U+25CC,U+FB50-FDFF,U+FE70-FEFF",
  },
  thai: {
    sample: "สวัสดี",
    label: "Thai",
    test: /[\u0e00-\u0e7f]/,
    range: "U+0E01-0E5B,U+200C-200D,U+25CC",
  },
  sinhala: {
    sample: "ආයුබෝවන්",
    label: "Sinhala",
    test: /[\u0d80-\u0dff]/,
    range: "U+0964-0965,U+0D81-0DF4,U+1CF2,U+200C-200D,U+25CC,U+111E1-111F4",
  },
  han: {
    sample: "你好",
    label: "Chinese, Japanese",
    test: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\uff01-\uff60]/u,
    range: "",
  },
  hangul: {
    sample: "안녕",
    label: "Korean",
    test: /\p{Script=Hangul}/u,
    range: "",
  },
} as const;
export type Script = keyof typeof SCRIPTS;

export type IndicFace = { family: string; file: string; range: string };
// fallback draws a script for any run whose font lacks it; one per script
type Role = "fallback" | "display" | "text";
export type IndicFont = {
  family: string;
  script: Script;
  role: Role;
  weights: string;
  faces: IndicFace[];
};

const WEIGHTS: Record<Role, string> = { fallback: "100 800", display: "400 800", text: "400" };
const font = (
  family: string,
  slug: string,
  script: Script,
  role: Role,
  weights = WEIGHTS[role],
): IndicFont => ({
  family,
  script,
  role,
  weights,
  faces: [
    { family, file: `ind-${slug}-${script}`, range: SCRIPTS[script].range },
    { family, file: `ind-${slug}-latin`, range: LATIN },
  ],
});

// one family for two scripts
const ARIMA = font("Arima", "arima", "tamil", "display", "100 700");
ARIMA.faces.push({
  family: "Arima",
  file: "ind-arima-malayalam",
  range: SCRIPTS.malayalam.range,
});

const ALKATRA = font("Alkatra", "alkatra", "devanagari", "display", "700");
ALKATRA.faces.push({
  family: "Alkatra",
  file: "ind-alkatra-bengali",
  range: SCRIPTS.bengali.range,
});

// baloo is rounded and friendly (menus, festivals); anek is firm and even (banners, body);
// the rest give each region a serif, a brush or a hand so indian designs are not all baloo
export const INDIC: readonly IndicFont[] = [
  font("Baloo 2", "baloo-2", "devanagari", "display"),
  font("Baloo Thambi 2", "baloo-thambi-2", "tamil", "display"),
  font("Baloo Tammudu 2", "baloo-tammudu-2", "telugu", "display"),
  font("Baloo Tamma 2", "baloo-tamma-2", "kannada", "display"),
  font("Baloo Chettan 2", "baloo-chettan-2", "malayalam", "display"),
  font("Baloo Da 2", "baloo-da-2", "bengali", "display"),
  font("Baloo Bhai 2", "baloo-bhai-2", "gujarati", "display"),
  font("Baloo Paaji 2", "baloo-paaji-2", "gurmukhi", "display"),
  font("Anek Devanagari", "anek-devanagari", "devanagari", "fallback"),
  font("Anek Tamil", "anek-tamil", "tamil", "fallback"),
  font("Anek Telugu", "anek-telugu", "telugu", "fallback"),
  font("Anek Kannada", "anek-kannada", "kannada", "fallback"),
  font("Anek Malayalam", "anek-malayalam", "malayalam", "fallback"),
  font("Anek Bangla", "anek-bangla", "bengali", "fallback"),
  font("Anek Gujarati", "anek-gujarati", "gujarati", "fallback"),
  font("Anek Gurmukhi", "anek-gurmukhi", "gurmukhi", "fallback"),
  font("Rozha One", "rozha-one", "devanagari", "display", "400"),
  font("Yatra One", "yatra-one", "devanagari", "display", "400"),
  font("Tiro Devanagari Hindi", "tiro-devanagari-hindi", "devanagari", "text"),
  font("Kalam", "kalam", "devanagari", "display", "400"),
  font("Tiro Tamil", "tiro-tamil", "tamil", "text"),
  font("Kavivanar", "kavivanar", "tamil", "display", "400"),
  font("Tiro Telugu", "tiro-telugu", "telugu", "text"),
  font("Ramaraja", "ramaraja", "telugu", "display", "400"),
  font("Tiro Kannada", "tiro-kannada", "kannada", "text"),
  font("Manjari", "manjari", "malayalam", "text"),
  font("Galada", "galada", "bengali", "display", "400"),
  font("Rasa", "rasa", "gujarati", "text", "300 700"),
  font("Amita", "amita", "devanagari", "display", "700"),
  font("Modak", "modak", "devanagari", "display", "400"),
  font("Shrikhand", "shrikhand", "gujarati", "display", "400"),
  ARIMA,
  font("Gajraj One", "gajraj-one", "devanagari", "display", "400"),
  font("Jaini", "jaini", "devanagari", "display", "400"),
  font("Ranga", "ranga", "devanagari", "display", "700"),
  font("Tillana", "tillana", "devanagari", "display", "800"),
  font("Khand", "khand", "devanagari", "display", "700"),
  ALKATRA,
  font("Atma", "atma", "bengali", "display", "700"),
  font("Mogra", "mogra", "gujarati", "display", "400"),
  font("Kumar One", "kumar-one", "gujarati", "display", "400"),
  font("Coiny", "coiny", "tamil", "display", "400"),
  font("Langar", "langar", "gurmukhi", "display", "400"),
  font("Gulzar", "gulzar", "arabic", "display", "400"),
  font("Rakkas", "rakkas", "arabic", "display", "400"),
  font("Tiro Bangla", "tiro-bangla", "bengali", "text"),
  font("Tiro Gurmukhi", "tiro-gurmukhi", "gurmukhi", "text"),
  font("Noto Nastaliq Urdu", "noto-nastaliq-urdu", "arabic", "fallback", "400 700"),
  font("Reem Kufi", "reem-kufi", "arabic", "display", "700"),
  font("Aref Ruqaa", "aref-ruqaa", "arabic", "display", "700"),
  font("Lalezar", "lalezar", "arabic", "display", "400"),
  font("Noto Sans Thai", "noto-sans-thai", "thai", "fallback", "100 900"),
  font("Mitr", "mitr", "thai", "display", "600"),
  font("Charm", "charm", "thai", "display", "700"),
  font("Noto Sans Sinhala", "noto-sans-sinhala", "sinhala", "fallback", "100 900"),
  font("Abhaya Libre", "abhaya-libre", "sinhala", "display", "800"),
];

// the family that draws a script when a run's own font has no glyphs for it: the one marked so,
// or the first in cuts
export const SCRIPT_FALLBACK = Object.fromEntries([
  ...CUT_FONTS.toReversed().map((f) => [f.script, f.family]),
  ...INDIC.filter((f) => f.role === "fallback").map((f) => [f.script, f.family]),
]) as Record<Script, string>;

// geist carries the rupee sign that most latin families lack
export const FALLBACK_FAMILIES = ["Geist", ...Object.values(SCRIPT_FALLBACK)];

// the same chain for dom text (the editor overlay) as the canvas uses
export const fallbackCss = (family: string) =>
  [family, ...FALLBACK_FAMILIES].map((f) => `"${f}"`).join(", ");

export function scriptsIn(text: string) {
  return (Object.keys(SCRIPTS) as Script[]).filter((s) => SCRIPTS[s].test.test(text));
}
