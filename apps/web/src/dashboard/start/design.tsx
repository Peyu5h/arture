"use client";

import { Button, cn } from "@arture/ui";
import { Plus } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { GROUPS, type Group, POPULAR, turned, withBleed } from "@/lib/presets";
import { useMaker } from "./make";
import { Begin, BlankSheet, row, Sheet } from "./sheet";

export const TABS = [
  "Popular",
  ...(Object.keys(GROUPS) as Group[]),
  "Your own",
] as const satisfies readonly string[];
export type Tab = "Popular" | Group | "Your own";

const OwnSize = dynamic(() => import("./own-size").then((m) => m.OwnSize), {
  loading: () => <div aria-busy className="h-44" />,
});

export function DesignStarts({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const make = useMaker();
  const [flat, setFlat] = useState(false);
  const [bleed, setBleed] = useState(false);
  const print = tab === "Print";
  const sizes = tab === "Popular" ? POPULAR : tab === "Your own" ? [] : GROUPS[tab];
  const shown = print
    ? sizes.map((s) => {
        // cards and postcards lie flat already
        const laid = flat && s.h > s.w ? turned(s) : s;
        return bleed ? withBleed(laid) : laid;
      })
    : sizes;
  return (
    <>
      <div className="flex min-h-7 flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="font-semibold text-sm">Blank canvas</h2>
        <fieldset
          aria-label="Sizes for"
          className="-mx-2 flex max-w-full overflow-x-auto text-sm max-sm:w-[calc(100%+1rem)]"
        >
          {TABS.map((t) => (
            <Button
              key={t}
              variant="ghost"
              aria-pressed={t === tab}
              onClick={() => onTab(t)}
              className={cn("px-2 font-normal", t === tab && "font-medium text-fg")}
            >
              {t}
            </Button>
          ))}
        </fieldset>
        {print && (
          <div className="flex gap-4 text-fg-muted text-xs sm:ml-auto">
            <Check label="Landscape" on={flat} onChange={setFlat} />
            <Check label="Add 3 mm bleed" on={bleed} onChange={setBleed} />
          </div>
        )}
      </div>
      {tab === "Your own" ? (
        <OwnSize onPick={make.design} />
      ) : (
        <ul
          key={tab}
          className={cn(row, "fade-in mt-5 animate-in duration-(--duration-base) sm:min-h-44")}
        >
          {shown.map((s) => (
            <BlankSheet key={s.id} size={s} bleed={print && bleed} onPick={make.design} />
          ))}
          {tab === "Popular" && (
            <Begin name="Your own" note="px, mm, cm, in" onClick={() => onTab("Your own")}>
              <Sheet w={1} h={1} className="border-dashed">
                <Plus size={16} strokeWidth={1.5} absoluteStrokeWidth />
              </Sheet>
            </Begin>
          )}
        </ul>
      )}
    </>
  );
}

function Check({
  label,
  on,
  onChange,
}: {
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-1.5 hover:text-fg">
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => onChange(e.target.checked)}
        className="size-3.5 accent-(--fg)"
      />
      {label}
    </label>
  );
}
