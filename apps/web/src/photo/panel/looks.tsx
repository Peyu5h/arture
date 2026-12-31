import { LOOKS } from "@arture/photo";
import { cn } from "@arture/ui";
import { useEffect, useState } from "react";
import { Slider } from "@/editor/slider";
import { sample, whenReady } from "../reading";
import type { Session } from "../session";
import type { Edit } from "./edit";

const [W, H] = [100, 75];

// every look on the picture itself, drawn small one after the other while nothing else is going on
function useSamples(s: Session) {
  const [made, setMade] = useState<ReadonlyMap<string, string>>(new Map());
  const of = `${s.active} ${[...s.photo.assets()].join()}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: anew when another picture is under it
  useEffect(() => {
    let stop = false;
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [W * 2, H * 2];
    const run = async () => {
      const out = new Map<string, string>();
      for (const { id } of LOOKS) {
        await new Promise((go) => (window.requestIdleCallback ?? setTimeout)(go));
        const px = !stop && sample(s, { look: { id, amount: 100 } }, { w: W * 2, h: H * 2 });
        if (!px) return;
        canvas.getContext("2d")!.putImageData(px, 0, 0);
        out.set(id, canvas.toDataURL("image/webp", 0.8));
        setMade(new Map(out));
      }
    };
    const off = whenReady(s, () => void run());
    return () => {
      stop = true;
      off();
    };
  }, [s, of]);
  return made;
}

export function LooksBox({ s, edit }: { s: Session; edit: Edit }) {
  const made = useSamples(s);
  const { look } = edit.d;
  return (
    <>
      <ul aria-label="Looks" className="grid grid-cols-3 gap-x-2 gap-y-2.5 pb-2">
        {LOOKS.map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={look?.id === id}
              onClick={() =>
                edit.set({
                  look: look?.id === id ? undefined : { id, amount: look?.amount ?? 100 },
                })
              }
              className="group block w-full text-left focus-visible:outline-none"
            >
              <span
                className={cn(
                  "block aspect-4/3 overflow-hidden rounded-xs bg-surface-hover ring-1 ring-border group-hover:ring-border-strong group-focus-visible:outline-2 group-focus-visible:outline-ring",
                  look?.id === id && "outline-2 outline-fg outline-offset-1",
                )}
              >
                {made.get(id) && (
                  // biome-ignore lint/performance/noImgElement: drawn here a moment ago
                  <img src={made.get(id)} alt="" className="size-full object-cover" />
                )}
              </span>
              <span className="mt-1 block truncate text-2xs text-fg-muted group-aria-pressed:text-fg">
                {name}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {look && (
        <Slider
          label="Strength"
          min={0}
          max={100}
          value={look.amount}
          onMove={(amount) => edit.try({ look: { ...look, amount } })}
          onChange={(amount) => edit.set({ look: { ...look, amount } })}
        />
      )}
    </>
  );
}
