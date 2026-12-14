import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Cta } from "./magnetic";

const FAQ = [
  [
    "What is Arture?",
    "A creative suite that starts with a design canvas. Slides, docs, sheets, video and sites follow, all on the same engine, with an agent that edits through the same operations you do.",
  ],
  [
    "What works today?",
    "The design canvas: shapes, text you edit in place, images, layers, pages, 35 templates, undo and redo, and export to PNG, JPG, SVG and PDF. Your work saves on your device as you go.",
  ],
  ["Is it free?", "Yes. Everything in the preview is free, with no card and no account."],
  [
    "Do I need an account?",
    "No. You can start as a guest. Your designs are stored in this browser until you sign in.",
  ],
  [
    "Where is my work stored?",
    "In your browser's storage on this device. Account sync is on the roadmap; nothing is uploaded until then.",
  ],
  [
    "Does it work in Indian languages?",
    "Yes. Hindi, Marathi, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati and Punjabi type correctly on the canvas and in PDF and SVG exports, prices use the rupee sign, and there are templates for menus, festivals and ward elections.",
  ],
  [
    "When does the agent arrive?",
    "Ask Arture is built into the editor and in testing now. It shows each step it takes, and a whole run undoes in one step.",
  ],
  [
    "Which AI models will it use?",
    "Fast, low-cost models by default, with the option to bring your own API key. We will never ask for your consumer chat subscription login.",
  ],
  [
    "Can I use it on a phone?",
    "The home screen works on phones. The editor is built for a desktop or tablet with a pointer for now.",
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
          <p className="font-mono text-highlight-fg text-xs">06 / Questions</p>
          <h2 id="faq-title" className="mt-4 font-display text-6xl">
            Asked often<span className="text-brand">.</span>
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

export function Closing() {
  return (
    <section aria-labelledby="closing-title" className="border-border border-t">
      <div className="mx-auto max-w-360 px-6 py-32 md:px-10">
        <h2 id="closing-title" className="hero-title max-w-5xl font-display">
          Start with a blank page<span className="text-brand">.</span>
          <br />
          <em className="text-fg-muted">Finish with something you made.</em>
        </h2>
        <div className="mt-12 flex flex-wrap items-center gap-6">
          <Cta />
          <p className="max-w-xs text-fg-muted">
            Free in preview. Your work saves on this device, no account needed.
          </p>
        </div>
      </div>
    </section>
  );
}
