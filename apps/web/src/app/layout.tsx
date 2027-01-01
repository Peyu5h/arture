import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SITE } from "@/lib/site";
import { themeScript } from "@/lib/theme";
import { Providers } from "./providers";
import { dmMono, dmSans, Geist, GeistMono } from "./theme-fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  // every page names its own address, without what was added to it
  alternates: { canonical: "./" },
  openGraph: { siteName: "Arture", type: "website", images: "/share/arture.jpg" },
  twitter: { card: "summary_large_image" },
  title: { default: "Arture", template: "%s · Arture" },
  description:
    "Design, slides, docs and sheets, with an agent that edits and asks before it changes.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfcfd" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0c" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="graphite"
      className={`${Geist.variable} ${GeistMono.variable} ${dmSans.variable} ${dmMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static pre-paint theme script */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
