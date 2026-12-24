"use client";

// runs while the html is read; after a client navigation it is only text
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      // biome-ignore lint/security/noDangerouslySetInnerHtml: our own static script
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
