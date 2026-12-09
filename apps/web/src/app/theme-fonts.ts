import { DM_Mono, DM_Sans } from "next/font/google";

// citron theme only, so not preloaded
export const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", preload: false });
export const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  preload: false,
});
