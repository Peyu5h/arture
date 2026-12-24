// canvas text needs each family registered under the name the engine writes
const face = (family: string, file: string, weight = "100 900", style = "normal") => ({
  family,
  file,
  weight,
  style,
});
export const CANVAS_FACES = [
  face("Geist", "Geist-Variable"),
  face("Instrument Serif", "InstrumentSerif-Regular", "400"),
  face("Instrument Serif", "InstrumentSerif-Italic", "400", "italic"),
  face("Bricolage Grotesque", "BricolageGrotesque-Variable", "200 800"),
  face("Fraunces", "Fraunces-Variable"),
  face("Fraunces", "Fraunces-Italic-Variable", "100 900", "italic"),
  face("Syne", "Syne-Variable", "400 800"),
  face("Anton", "Anton-Regular", "400"),
  face("JetBrains Mono", "JetBrainsMono-Variable", "100 800"),
];
