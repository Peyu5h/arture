import { DM_Mono, DM_Sans } from "next/font/google";
import localFont from "next/font/local";

// next names the css face after the constant: designs set in Geist draw with this one, so the
// file is fetched once (lib/font-catalogue.ts)
export const Geist = localFont({
  src: "../../public/fonts/Geist-Variable.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
});
// small labels only, so not preloaded
export const GeistMono = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  adjustFontFallback: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
  weight: "100 900",
  preload: false,
});

// citron theme only, so not preloaded
export const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", preload: false });
export const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  preload: false,
});
