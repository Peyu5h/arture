import { Circle, Frame, Hand, ImageIcon, Layers, MousePointer2, Square, Type } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { at } from "./at";

const icon = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true };
const PROMPT = "Make a warm poster for a Diwali sale at my bakery";
const LAYERS = [
  { name: "Order button", a: 0.4 },
  { name: "Offer line", a: 0.35 },
  { name: "Headline", a: 0.3 },
  { name: "Diya", a: 0.25 },
  { name: "Background", a: 0.2 },
];
const EDITS = ["Warmer background", "Headline to 112 px", "Add an order button"];

// mock editor driven by the parent scene's --p; mirrors the real editor's layout
export function MiniCanvas() {
  return (
    <div className="flex aspect-16/10 w-full flex-col overflow-hidden rounded-lg border border-border-strong bg-surface text-fg shadow-lg">
      <div className="flex h-10 shrink-0 items-center gap-3 border-border border-b px-3 text-xs">
        <LogoMark />
        <span className="font-medium">Diwali sale poster</span>
        <span className="flex items-center gap-1.5 text-fg-subtle">
          <span className="size-1.5 rounded-full bg-success" />
          Saved on this device
        </span>
        <span className="ml-auto hidden h-6 items-center rounded-sm bg-accent px-2.5 font-medium text-accent-fg sm:inline-flex">
          Share
        </span>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-11 shrink-0 flex-col items-center gap-1 border-border border-r py-2 text-fg-muted sm:flex">
          {[MousePointer2, Frame, Square, Circle, Type, ImageIcon, Hand].map((I, i) => (
            <span
              key={I.displayName ?? i}
              className={`grid size-7 place-items-center rounded-sm ${i === 0 ? "bg-highlight text-highlight-fg" : ""}`}
            >
              <I {...icon} />
            </span>
          ))}
        </div>
        <div className="hidden w-44 shrink-0 border-border border-r p-2 text-xs lg:block">
          <p className="flex h-6 items-center gap-1.5 px-1 font-medium text-fg-muted">
            <Layers size={12} strokeWidth={1.5} absoluteStrokeWidth /> Layers
          </p>
          {LAYERS.map((l) => (
            <p
              key={l.name}
              style={at(l.a)}
              className={`ramp show flex h-6 items-center rounded-sm px-1.5`}
            >
              {l.name}
            </p>
          ))}
        </div>

        <div className="relative min-w-0 flex-1 overflow-hidden bg-canvas">
          <div aria-hidden className="absolute inset-0 dot-grid" />
          <div style={at(0.84, 0.04)} className="ramp unfade absolute inset-0">
            <Poster />
          </div>
          <Proposal />
          <Variants />
          <div
            style={at(0.82, 0.04)}
            className="ramp unfade absolute inset-x-4 bottom-4 mx-auto flex h-10 max-w-md items-center gap-2 rounded-md border border-border-strong bg-surface-raised pr-1.5 pl-3 text-xs shadow-md"
          >
            <span style={at(0.02, 0.15)} className="ramp type truncate">
              {PROMPT}
            </span>
            <span className="ml-auto grid size-7 shrink-0 place-items-center rounded-sm bg-accent text-accent-fg">
              ↑
            </span>
          </div>
        </div>

        <div className="hidden w-52 shrink-0 space-y-3 border-border border-l p-3 text-xs md:block">
          <p className="font-medium text-fg-muted">Text</p>
          <Field label="Font" value="Instrument Serif" />
          <div className="relative">
            <Field label="Size" value="96" a={0.58} out />
            <div style={at(0.58, 0.03)} className="ramp fade absolute inset-0">
              <Field label="Size" value="112" highlight />
            </div>
          </div>
          <Field label="Fill" value="#FFF4D6" swatch="#fff4d6" />
          <p className="pt-2 font-medium text-fg-muted">Layout</p>
          <div className="grid grid-cols-2 gap-2">
            <Field label="X" value="96" />
            <Field label="Y" value="180" />
            <Field label="W" value="888" />
            <Field label="H" value="240" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  swatch,
  highlight,
  a,
  out,
}: {
  label: string;
  value: string;
  swatch?: string;
  highlight?: boolean;
  a?: number;
  out?: boolean;
}) {
  return (
    <span
      style={a === undefined ? undefined : at(a, 0.03)}
      className={`flex h-7 items-center gap-2 rounded-sm border px-2 tabular-nums ${a === undefined ? "" : "ramp"} ${out ? "unfade" : ""} ${highlight ? "border-selection bg-highlight" : "border-border bg-bg"}`}
    >
      <span className="w-6 text-fg-subtle">{label}</span>
      {swatch && (
        <span className="size-3 rounded-xs border border-a-5" style={{ background: swatch }} />
      )}
      <span className="truncate">{value}</span>
    </span>
  );
}

function Poster() {
  return (
    <div className="poster">
      <div style={at(0.2)} className="ramp fade poster-bg" />
      <div style={at(0.25)} className="ramp show poster-sun" />
      <div style={at(0.3)} className="ramp show poster-title font-display">
        <span style={at(0.58, 0.03)} className="ramp unfade absolute">
          Diwali sale
        </span>
        <span style={at(0.58, 0.03)} className="ramp fade poster-title-big">
          Festival of sweets
        </span>
      </div>
      <p style={at(0.35)} className="ramp show poster-line">
        Every box 20 percent off this week
      </p>
      <span style={at(0.4)} className="ramp show poster-cta">
        Order now
      </span>
      <div style={at(0.46, 0.03, 0.7)} className="window fade poster-select">
        {["-top-1 -left-1", "-top-1 -right-1", "-bottom-1 -left-1", "-bottom-1 -right-1"].map(
          (p) => (
            <span key={p} className={`absolute size-2 border border-selection bg-white ${p}`} />
          ),
        )}
      </div>
    </div>
  );
}

function Proposal() {
  return (
    <div
      style={at(0.64, 0.04, 0.84)}
      className="window show absolute top-4 right-4 w-56 rounded-md border border-border-strong bg-surface-raised p-3 text-xs shadow-md"
    >
      <p className="font-medium">Agent proposes 3 edits</p>
      <ul className="mt-2 space-y-1.5 text-fg-muted">
        {EDITS.map((e) => (
          <li key={e} className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-selection" />
            {e}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-1.5">
        <span className="inline-flex h-6 items-center rounded-sm bg-accent px-2 font-medium text-accent-fg">
          Accept
        </span>
        <span className="inline-flex h-6 items-center rounded-sm border border-border-strong px-2">
          Discard
        </span>
      </div>
    </div>
  );
}

const SIZES = ["story", "slide", "banner"] as const;

function Variants() {
  return (
    <div className="variants-row">
      {SIZES.map((s, i) => (
        <div
          key={s}
          style={at(0.86 + i * 0.03, 0.04)}
          className={`ramp show variant-item variant-${s} flex flex-col items-center gap-1`}
        >
          <div className="variant">
            <span className="variant-sun" />
            <span className="variant-line" />
          </div>
          <span className="text-2xs text-fg-muted capitalize">{s}</span>
        </div>
      ))}
    </div>
  );
}
