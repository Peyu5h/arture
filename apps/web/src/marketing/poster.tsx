import { cn } from "@arture/ui";
import { at } from "./at";

// the sample design used across the landing; staged=true builds it layer by layer from --p
export const LAYERS = [
  { name: "Background", cls: "poster-bg", a: 0.3 },
  { name: "Sun", cls: "poster-sun", a: 0.36 },
  { name: "Ring", cls: "poster-arch", a: 0.4 },
  { name: "Kicker", cls: "poster-kicker", a: 0.44, text: "Studio Lumen · 2027" },
  { name: "Headline", cls: "poster-title font-display", a: 0.48, text: "Design\nweek" },
  { name: "Dates", cls: "poster-line", a: 0.53, text: "Talks and open studios, 14 to 18 Feb" },
  { name: "Button", cls: "poster-cta", a: 0.58, text: "Get passes" },
] as const;

export function Poster({ staged, className }: { staged?: boolean; className?: string }) {
  return (
    <div className={cn("poster", className)}>
      {LAYERS.map((l) => (
        <div
          key={l.name}
          style={staged ? at(l.a, 0.05) : undefined}
          className={cn(l.cls, staged && "ramp show", "whitespace-pre-line")}
        >
          {"text" in l ? l.text : null}
        </div>
      ))}
    </div>
  );
}

// an empty artboard, selected, waiting for the first layer
export function Blank({ className }: { className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <p className="absolute -top-6 left-0 flex w-full justify-between font-mono text-2xs text-fg-subtle">
        <span>Untitled</span>
        <span>1080 × 1350</span>
      </p>
      <div className="sheet blank relative aspect-4/5">
        <span className="blank-caret" />
      </div>
      <span aria-hidden className="studio-sel">
        <i className="handle -top-1 -left-1" />
        <i className="handle -top-1 -right-1" />
        <i className="handle -bottom-1 -left-1" />
        <i className="handle -right-1 -bottom-1" />
      </span>
    </div>
  );
}
