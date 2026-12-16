import { cn } from "@arture/ui";
import { at } from "./at";

// the prompt scene poster, a gig night; staged=true builds it layer by layer from --p
export const LAYERS = [
  { name: "Background", cls: "poster-bg", a: 0.3 },
  { name: "Halftone", cls: "night-dots", a: 0.36 },
  { name: "Kicker", cls: "poster-kicker font-mono", a: 0.42, text: "Warehouse 9 · live set" },
  { name: "Headline", cls: "poster-title", a: 0.47, text: "NIGHT\nSHIFT" },
  { name: "Rule", cls: "night-rule", a: 0.52 },
  { name: "Dates", cls: "poster-line font-mono", a: 0.55, text: "FRI 21 NOV · DOORS 22:00" },
  { name: "Button", cls: "poster-cta", a: 0.6, text: "Get tickets" },
] as const;

export function Poster({ staged, className }: { staged?: boolean; className?: string }) {
  return (
    <div className={cn("poster night", className)}>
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
