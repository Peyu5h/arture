import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ADVICE } from "@/found/advice";
import { BeginLink } from "@/found/begin";
import { crumbs, Facts } from "@/found/facts";
import { outline } from "@/found/outline";
import { at, beside, FOUND } from "@/found/pages";
import { pictureOf, Tiles } from "@/found/tile";

type Props = { params: Promise<{ shelf: string; name: string }> };

export const dynamicParams = false;
export const generateStaticParams = () =>
  FOUND.map(({ href }) => {
    const [, , shelf = "", name = ""] = href.split("/");
    return { shelf, name };
  });

async function found({ params }: Props) {
  const { shelf, name } = await params;
  return at(shelf, name) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const f = await found(props);
  const parts = outline(f.s).map((p) => p.title);
  const title = `${f.name}, free to edit`;
  const description = `${f.s.note}. Filled in with ${parts.slice(0, 4).join(", ")}. Change it in the browser and take it as Word or PDF.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: f.href,
      images: [{ url: `/share/${f.s.kind}/${f.s.id}.jpg`, width: 1200, height: 630, alt: f.name }],
    },
  };
}

export default async function TemplatePage(props: Props) {
  const f = await found(props);
  const { s, shelf, name } = f;
  return (
    <>
      <Facts of={crumbs(["Arture", "/"], ["Templates", "/templates"], [name, f.href])} />
      <nav aria-label="You are here" className="text-fg-muted text-sm">
        <Link href="/templates" className="hover:text-fg">
          Templates
        </Link>{" "}
        /{" "}
        <Link href={`/templates#${shelf.path}`} className="hover:text-fg">
          {shelf.title}
        </Link>
      </nav>
      <div className="mt-8 grid gap-10 md:grid-cols-12 md:gap-14">
        <div className="md:sticky md:top-8 md:order-last md:col-span-6 md:self-start">
          {/* biome-ignore lint/performance/noImgElement: small picture made by scripts/starters */}
          <img
            src={pictureOf(f)}
            alt={`The ${name.toLowerCase()}, filled in`}
            fetchPriority="high"
            className="w-full rounded-sm bg-white object-cover object-top ring-1 ring-border max-md:max-h-[55svh]"
          />
        </div>
        <div className="md:col-span-6">
          <h1 className="font-display text-5xl leading-none">{name}</h1>
          <p className="mt-4 text-fg-muted text-lg">{s.note}.</p>
          <div className="mt-6">
            <BeginLink kind={s.kind} start={s.id}>
              Use this template
            </BeginLink>
          </div>
          <h2 className="mt-12 font-display text-2xl">Before you write</h2>
          <p className="mt-2 max-w-prose">{ADVICE[s.kind]?.[s.id]}</p>
          <h2 className="mt-10 font-display text-2xl">What is in it</h2>
          <dl className="mt-3 divide-y divide-border border-border border-y">
            {outline(s).map((p) => (
              <div key={p.title} className="py-4">
                <dt className="font-medium">{p.title}</dt>
                {p.lines.map((l) => (
                  <dd key={l} className="mt-1 max-w-prose text-fg-muted text-sm">
                    {l}
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </div>
      </div>
      <section className="mt-20">
        <h2 className="mb-6 font-display text-3xl">More like this</h2>
        <Tiles of={beside(f)} />
      </section>
    </>
  );
}
