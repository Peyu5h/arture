import { SITE } from "@/lib/site";

type Fact = { "@type": string; [key: string]: unknown };

// what the page says, once more for machines
export function Facts({ of }: { of: Fact }) {
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: our own words, with < written out
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", ...of }).replaceAll(
          "<",
          "\\u003c",
        ),
      }}
    />
  );
}

export const crumbs = (...path: [name: string, href: string][]): Fact => ({
  "@type": "BreadcrumbList",
  itemListElement: path.map(([name, href], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: SITE + href,
  })),
});
