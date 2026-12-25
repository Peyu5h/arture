import { cn } from "@arture/ui";
import type { Part, View } from "./work";

const PAGE: [string, string][] = [["Size", "1080 × 1350"]];

// what the editor shows on its right: settings for the layer that is picked, all layers below
export function Side({ parts, view }: { parts: Part[]; view: View }) {
  const picked = parts.find((p) => p.id === view.picked);
  const photo = parts.find((p) => p.photo !== undefined);
  const lit = !!picked && picked === photo;
  return (
    <aside className="studio-side">
      <p className="flex h-6 items-center truncate font-medium text-fg">{picked?.name ?? "Page"}</p>
      <div className={cn("border-border border-b py-2", photo ? "min-h-34" : "min-h-26")}>
        {/* always there, so the cursor finds the slider the moment the photo is picked */}
        {photo && (
          <div className={cn(!lit && "hidden")}>
            <Slider name="Exposure" at={photo.photo ?? 0} live />
            <Slider name="Contrast" at={0.5} />
            <Slider name="Warmth" at={0.56} />
            <Slider name="Corners" at={0} />
          </div>
        )}
        {!lit && (
          <dl>
            {(picked?.facts ?? PAGE).map(([name, value]) => (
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
        {parts
          .slice(0, view.layers)
          .reverse()
          .map((p) => (
            <li
              key={p.id}
              className={cn(
                "studio-layer flex h-7 items-center truncate rounded-sm px-2",
                p === picked ? "bg-selection/20 text-fg" : "text-fg-muted",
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
