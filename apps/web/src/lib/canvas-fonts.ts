// canvas text needs each family registered under the name the engine writes
const FACES = [
  { family: "Geist", url: "/fonts/Geist-Variable.woff2", weight: "100 900", style: "normal" },
  {
    family: "Instrument Serif",
    url: "/fonts/InstrumentSerif-Regular.woff2",
    weight: "400",
    style: "normal",
  },
  {
    family: "Instrument Serif",
    url: "/fonts/InstrumentSerif-Italic.woff2",
    weight: "400",
    style: "italic",
  },
];

let loading: Promise<boolean> | null = null;

// resolves false when a face failed; the next call tries again
export function loadCanvasFonts() {
  loading ??= Promise.all(
    FACES.map(async ({ family, url, weight, style }) => {
      const face = new FontFace(family, `url(${url})`, { weight, style });
      document.fonts.add(await face.load());
    }),
  ).then(
    () => true,
    () => {
      loading = null;
      return false;
    },
  );
  return loading;
}
