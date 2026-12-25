import { cn } from "@arture/ui";
import { PARTS, type Part } from "./loop-poster";
import { LIGHT, type View } from "./studio-script";

const FACTS: Partial<Record<Part, [string, string][]>> = {
  ground: [
    ["Size", "1080 × 1350"],
    ["Background", "Vermilion"],
  ],
  tag: [
    ["Font", "Outfit"],
    ["Weight", "840"],
    ["Size", "105"],
  ],
  date: [
    ["Font", "Outfit"],
    ["Weight", "700"],
    ["Size", "37"],
  ],
};
const LETTERS: [string, string][] = [
  ["Font", "Outfit"],
  ["Weight", "840"],
  ["Size", "765"],
];
const isPhoto = (p: Part | null) => p === "shoe" || p === "shade";

// what the editor shows on its right: settings for the thing that is picked, all layers below
export function StudioSide({ view }: { view: View }) {
  const part = PARTS.find((p) => p.id === view.picked);
  return (
    <aside className="studio-side">
      <p className="flex h-6 items-center truncate font-medium text-fg">{part?.name ?? "Page"}</p>
      <div className="min-h-34 border-border border-b py-2">
        {/* always there, so the cursor can find the slider the moment the shoe is picked */}
        <div className={cn(!isPhoto(view.picked) && "hidden")}>
          <Slider name="Exposure" at={LIGHT} live />
          <Slider name="Contrast" at={0.5} />
          <Slider name="Warmth" at={0.56} />
          <Slider name="Corners" at={0} />
        </div>
        {!isPhoto(view.picked) && (
          <dl>
            {(FACTS[view.picked ?? "ground"] ?? LETTERS).map(([name, value]) => (
              <div key={name} className="flex h-7 items-center justify-between gap-2">
                <dt className="text-fg-subtle">{name}</dt>
                <dd className="truncate text-fg-muted">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <p className="mt-2 flex h-7 items-center font-medium text-fg-muted">Layers</p>
      <ul className="-mx-1">
        {PARTS.slice(0, view.layers)
          .reverse()
          .map((p) => (
            <li
              key={p.id}
              className={cn(
                "studio-layer flex h-7 items-center truncate rounded-sm px-2",
                view.picked === p.id ? "bg-selection/20 text-fg" : "text-fg-muted",
              )}
            >
              {p.name}
            </li>
          ))}
      </ul>
    </aside>
  );
}

function Slider({ name, at, live }: { name: string; at: number; live?: boolean }) {
  const place = `${at * 100}%`;
  return (
    <div className="flex h-7 items-center gap-2">
      <span className="w-16 shrink-0 text-fg-subtle">{name}</span>
      <span data-s={live && "knob-track"} className="studio-slider flex-1">
        <i data-s={live && "knob-bar"} style={{ width: place }} />
        <b data-s={live && "knob"} style={{ left: place }} />
      </span>
    </div>
  );
}
