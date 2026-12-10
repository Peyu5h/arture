import { cn } from "@arture/ui";
import { at } from "./at";

// the sample design used across the landing; staged=true builds it layer by layer from --p
export const LAYERS = [
  { name: "Background", cls: "poster-bg", a: 0.3 },
  { name: "Sun", cls: "poster-sun", a: 0.36 },
  { name: "Arch", cls: "poster-arch", a: 0.4 },
  { name: "Kicker", cls: "poster-kicker", a: 0.44, text: "Bakery Lumen" },
  { name: "Headline", cls: "poster-title font-display", a: 0.48, text: "Festival\nof sweets" },
  { name: "Offer", cls: "poster-line", a: 0.53, text: "Every box 20 percent off this week" },
  { name: "Button", cls: "poster-cta", a: 0.58, text: "Order now" },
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
