import { Instrument_Serif } from "next/font/google";
import localFont from "next/font/local";

export const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});
// anton, capitals and figures only, for the posters the landing draws itself
export const poster = localFont({ src: "./anton-caps.woff2", variable: "--font-poster" });
// outfit, only the letters of the shoe poster
export const loop = localFont({
  src: "./outfit-loop.woff2",
  variable: "--font-loop",
  weight: "100 900",
  preload: false,
});
// amita and tiro, only the hindi of the puja invitation
export const puja = localFont({
  src: "./amita-puja.woff2",
  variable: "--font-puja",
  preload: false,
});
export const pujaText = localFont({
  src: "./tiro-puja.woff2",
  variable: "--font-puja-text",
  preload: false,
});
// shantell sans, the handwriting on the whiteboard
export const marker = localFont({
  src: "./shantell-hand.woff2",
  variable: "--font-hand",
  preload: false,
});
