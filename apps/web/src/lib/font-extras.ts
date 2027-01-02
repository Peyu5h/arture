// letters past plain latin, in files of their own beside a family's first one, each fetched only
// when a text holds one of its letters: cat-lora.woff2, cat-lora-ext.woff2, cat-lora-vi.woff2
const RANGE = {
  // polish, czech, turkish, hungarian, yoruba and the rest of extended latin
  ext: "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
  // vietnamese
  vi: "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303,U+0309,U+0323,U+1EA0-1EF9,U+20AB",
  // russian, ukrainian and their neighbours
  cy: "U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116",
};
type Extra = keyof typeof RANGE;
// the files we have, by what comes with them
const HAS: Record<string, string> = {
  "ext vi cy":
    "cat-inter cat-manrope cat-playfair-display cat-lora cat-cormorant-garamond cat-eb-garamond cat-unbounded cat-pacifico-400 cat-ibm-plex-mono-400 cat-ibm-plex-mono-600 JetBrainsMono-Variable",
  ext: "cat-dm-sans cat-outfit cat-figtree cat-dm-serif-display-400 cat-libre-baskerville-400 cat-libre-baskerville-700 cat-bebas-neue-400 cat-archivo-black-400 cat-abril-fatface-400 InstrumentSerif-Regular InstrumentSerif-Italic Syne-Variable",
  "ext vi":
    "cat-space-grotesk cat-plus-jakarta-sans cat-work-sans cat-archivo cat-newsreader cat-big-shoulders-display cat-dancing-script cat-space-mono-400 cat-space-mono-700 Anton-Regular BricolageGrotesque-Variable Fraunces-Variable Fraunces-Italic-Variable",
  "ext cy": "cat-caveat",
};
const extras = new Map(
  Object.entries(HAS).flatMap(([kinds, files]) =>
    files.split(" ").map((file) => [file, kinds.split(" ") as Extra[]] as const),
  ),
);

export const extrasOf = (file: string) =>
  (extras.get(file) ?? []).map((kind) => ({ file: `${file}-${kind}`, range: RANGE[kind] }));

const tests = new Map<string, RegExp>();
// whether a text holds a letter of a unicode-range as css writes it
export function touches(range: string, text: string) {
  let test = tests.get(range);
  if (!test) {
    const of = range.replace(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?,?/gi, (_, a: string, b?: string) =>
      b ? `\\u{${a}}-\\u{${b}}` : `\\u{${a}}`,
    );
    test = new RegExp(`[${of}]`, "u");
    tests.set(range, test);
  }
  return test.test(text);
}
