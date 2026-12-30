import { BANDS, type Band } from "@arture/photo";
import { useState } from "react";
import { Slider } from "@/editor/slider";
import type { Edit } from "./edit";

const SWATCH: Record<Band, string> = {
  red: "#d64545",
  orange: "#df8a3c",
  yellow: "#d9c23f",
  green: "#5a9e54",
  aqua: "#3fa7a0",
  blue: "#4a7fd0",
  purple: "#8a63c7",
  magenta: "#c25a9c",
};

// each of eight colours on its own
export function Mix({ edit }: { edit: Edit }) {
  const [band, setBand] = useState<Band>("red");
  const now = edit.d.mix?.[band] ?? {};
  const mix = (patch: object) => ({ mix: { ...edit.d.mix, [band]: { ...now, ...patch } } });
  return (
    <>
      <div role="radiogroup" aria-label="Colour to change" className="flex justify-between py-1">
        {BANDS.map((b) => (
          // biome-ignore lint/a11y/useSemanticElements: a swatch, not a round button
          <button
            key={b}
            type="button"
            role="radio"
            aria-checked={band === b}
            aria-label={`${b[0]!.toUpperCase()}${b.slice(1)}`}
            title={`${b[0]!.toUpperCase()}${b.slice(1)}`}
            onClick={() => setBand(b)}
            style={{ background: SWATCH[b] }}
            className="size-5 rounded-xs focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 aria-checked:outline-2 aria-checked:outline-fg aria-checked:outline-offset-1"
          />
        ))}
      </div>
      {(
        [
          ["h", "Hue"],
          ["s", "Saturation"],
          ["l", "Lightness"],
        ] as const
      ).map(([k, label]) => (
        <Slider
          key={band + k}
          label={label}
          min={-100}
          max={100}
          value={now[k] ?? 0}
          onMove={(v) => edit.try(mix({ [k]: v }))}
          onChange={(v) => edit.set(mix({ [k]: v }))}
        />
      ))}
    </>
  );
}
