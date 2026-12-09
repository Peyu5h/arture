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
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-24 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="font-mono text-fg-subtle text-xs">05 / Questions</p>
          <h2 id="faq-title" className="mt-4 font-semibold text-4xl">
            Asked often
          </h2>
        </div>
        <div className="divide-y divide-border border-border border-y lg:col-span-8">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium text-base transition-colors duration-(--duration-fast) hover:text-fg-muted focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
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
    <section className="relative overflow-hidden border-border border-t">
      <div aria-hidden className="pointer-events-none absolute inset-0 dot-grid" />
      <div className="relative mx-auto max-w-6xl px-6 py-28 text-center">
        <h2 className="mx-auto max-w-3xl text-balance font-semibold text-5xl">
          One canvas. An agent that{" "}
          <em className="font-display font-normal text-brand tracking-normal">shows its work</em>.
        </h2>
        <p className="mx-auto mt-5 max-w-md text-fg-muted text-lg">
          Start a design now. It saves on your device, no account needed.
        </p>
        <Link
          href="/app"
          className="mt-10 inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-5 font-medium text-accent-fg text-base shadow-ctl-accent transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
        >
          Start for free <ArrowRight size={16} strokeWidth={1.5} absoluteStrokeWidth />
        </Link>
      </div>
    </section>
  );
}
