import { ArrowRight } from "lucide-react";
import Link from "next/link";

const FAQ = [
  [
    "What is Arture?",
    "A creative suite that starts with a design canvas. Slides, docs, sheets, video and sites follow, all on the same engine, with an agent that edits through the same operations you do.",
  ],
  [
    "What works today?",
    "The design canvas: frames, rectangles, ellipses, text, layers, the inspector, undo and redo, zoom, and saving on your device as you work. The home screen keeps every draft.",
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
    "When does the agent arrive?",
    "It is the next phase of the build. It will propose edits you review, and a whole run will undo in one step.",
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
        <div className="lg:col-span-4">
          <p className="font-mono text-brand text-xs">06 / Questions</p>
          <h2 id="faq-title" className="mt-4 font-display text-6xl">
            Asked often<span className="text-brand">.</span>
          </h2>
        </div>
        <div className="divide-y divide-border border-border border-y lg:col-span-8">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group">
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
          <Link
            href="/app"
            className="group inline-flex h-14 items-center gap-2 rounded-xl bg-accent px-6 font-medium text-accent-fg text-lg shadow-ctl-accent transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
          >
            Start designing
            <ArrowRight
              size={18}
              strokeWidth={1.5}
              absoluteStrokeWidth
              className="transition-transform duration-(--duration-base) group-hover:translate-x-0.5"
            />
          </Link>
          <p className="max-w-xs text-fg-muted">
            Free in preview. Your work saves on this device, no account needed.
          </p>
        </div>
      </div>
    </section>
  );
}
