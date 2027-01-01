import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BeginLink } from "@/found/begin";
import { Facts } from "@/found/facts";
import { FOUND } from "@/found/pages";
import { Tiles } from "@/found/tile";
import { TOOLS, toolAt } from "@/found/tools";
import { SITE } from "@/lib/site";

type Props = { params: Promise<{ tool: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => TOOLS.map((t) => ({ tool: t.slug }));
const found = async ({ params }: Props) => toolAt((await params).tool) ?? notFound();

export async function generateMetadata(props: Props): Promise<Metadata> {
  const t = await found(props);
  return { title: `Free online ${t.name.toLowerCase()}`, description: t.note };
}

export default async function ToolPage(props: Props) {
  const t = await found(props);
  const begin = FOUND.filter((f) => f.s.kind === t.begin).slice(0, 8);
  return (
    <>
      <Facts
        of={{
          "@type": "WebApplication",
          name: `Arture ${t.name.toLowerCase()}`,
          description: t.note,
          url: `${SITE}/tools/${t.slug}`,
          applicationCategory: "DesignApplication",
          operatingSystem: "Any, in a browser",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />
      <Facts
        of={{
          "@type": "FAQPage",
          mainEntity: t.asked.map(([name, text]) => ({
            "@type": "Question",
            name,
            acceptedAnswer: { "@type": "Answer", text },
          })),
        }}
      />
      <h1 className="font-display text-5xl leading-none md:text-7xl">{t.name}</h1>
      <p className="mt-5 max-w-2xl text-fg-muted text-lg">{t.lead}</p>
      <div className="mt-7">
        <BeginLink kind={t.begin}>{t.begin ? "Begin now" : "Open the app"}</BeginLink>
      </div>
      <section aria-label="What it does" className="mt-16 grid gap-x-12 gap-y-9 md:grid-cols-2">
        {t.does.map(([title, text]) => (
          <div key={title} className="border-border border-t pt-4">
            <h2 className="font-medium text-lg">{title}</h2>
            <p className="mt-1.5 max-w-prose text-fg-muted">{text}</p>
          </div>
        ))}
      </section>
      {begin.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 font-display text-3xl">Begin with one of these</h2>
          <Tiles of={begin} />
        </section>
      )}
      <section className="mt-20">
        <h2 className="mb-4 font-display text-3xl">Asked often</h2>
        <dl className="divide-y divide-border border-border border-y">
          {t.asked.map(([q, a]) => (
            <div key={q} className="grid gap-1 py-5 md:grid-cols-3 md:gap-8">
              <dt className="font-medium">{q}</dt>
              <dd className="max-w-prose text-fg-muted md:col-span-2">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
