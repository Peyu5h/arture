import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Star } from "./scene";

const FAQ = [
  [
    "What is Arture?",
    "One place to make posters, slides, videos, photos and documents. You can do it all by hand, or say what you need and let Arture, the agent, do it in front of you with the same tools.",
  ],
  [
    "What works today?",
    "The design canvas, slides with presenting and PowerPoint export, the video editor, photo tools and documents, plus a library of templates. Exports are PNG, JPG, WebP, SVG, PDF, PowerPoint, Word and MP4. Sheets come next.",
  ],
  [
    "Does the agent make things up?",
    "It works from what you tell it, and asks when something it needs is missing, such as a date or a price. Then it looks at the finished page and fixes what is off.",
  ],
  [
    "Can I change what it makes?",
    "Yes. Everything stays in layers you can move, rewrite and recolour, and a whole answer comes off in one undo.",
  ],
  ["Is it free?", "Yes. Everything in the preview is free, with no card and no account."],
  [
    "Where is my work stored?",
    "In this browser, on this device, and it saves as you go. What you send to Arture goes to our servers to do the work.",
  ],
  [
    "Does it work in other languages?",
    "Yes. Non-Latin scripts set correctly on the canvas, and the text stays searchable in PDF and SVG exports.",
  ],
  [
    "Can I use it on a phone?",
    "You can start and look at work on a phone. For real editing, use a tablet or a computer with a pointer for now.",
  ],
] as const;

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map(([q, a]) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
};

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-border border-t">
      <div className="mx-auto grid max-w-360 gap-10 px-6 py-28 md:px-10 lg:grid-cols-12">
        <div className="self-start lg:sticky lg:top-24 lg:col-span-4">
          <p className="font-mono text-highlight-fg text-xs">07 / Questions</p>
          <h2 id="faq-title" className="mt-4 font-display text-6xl">
            Asked often
            <Star />
          </h2>
          <p className="mt-6 max-w-xs text-fg-muted">
            The quickest answer is the product itself. It opens in the browser, nothing to install.
          </p>
          <Link
            href="/app"
            className="mt-4 inline-flex items-center gap-1.5 border-fg border-b pb-0.5 font-medium transition-colors duration-(--duration-fast) hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-ring"
          >
            Open Arture <ArrowRight size={14} strokeWidth={1.5} absoluteStrokeWidth />
          </Link>
        </div>
        <div className="divide-y divide-border border-border border-y lg:col-span-8">
          {FAQ.map(([q, a], i) => (
            <details key={q} open={i === 0} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-display text-2xl transition-colors duration-(--duration-fast) hover:text-fg-muted focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                {q}
                <span
                  aria-hidden
                  className="text-fg-subtle transition-transform duration-(--duration-base) group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="max-w-2xl pb-5 text-fg-muted">{a}</p>
            </details>
          ))}
        </div>
      </div>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: static json-ld
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </section>
  );
}
