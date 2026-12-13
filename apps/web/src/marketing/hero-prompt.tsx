import { ArrowUp } from "lucide-react";

const IDEAS = ["Diwali sale post", "Tiffin menu in Tamil", "Wedding invite"];

// a plain get form, so the prompt reaches the app before any script has loaded
export function HeroPrompt() {
  return (
    <form action="/app" method="get" className="w-full max-w-md">
      <label className="group flex h-14 items-center gap-2 rounded-md border border-border-strong bg-surface-raised pr-2 pl-4 shadow-ctl transition-colors duration-(--duration-fast) hover:border-border-control focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
        <span className="sr-only">Describe what to make</span>
        <input
          name="prompt"
          required
          maxLength={500}
          autoComplete="off"
          placeholder="Describe what to make"
          className="min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-fg-subtle"
        />
        <button
          type="submit"
          aria-label="Start with this prompt"
          className="grid size-10 shrink-0 place-items-center rounded-sm bg-fg text-bg transition-opacity duration-(--duration-fast) hover:opacity-85 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 active:opacity-75"
        >
          <ArrowUp size={18} strokeWidth={1.5} absoluteStrokeWidth />
        </button>
      </label>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-fg-subtle text-xs">
        <span>Try</span>
        {IDEAS.map((i) => (
          <a
            key={i}
            href={`/app?prompt=${encodeURIComponent(i)}`}
            className="underline decoration-border-strong underline-offset-4 hover:text-fg hover:decoration-fg focus-visible:outline-2 focus-visible:outline-ring"
          >
            {i}
          </a>
        ))}
      </p>
    </form>
  );
}
