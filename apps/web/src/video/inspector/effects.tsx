import { Button } from "@arture/ui";
import type { Effect, Footage } from "@arture/video";
import { EFFECTS } from "@arture/video/library";
import { X } from "lucide-react";
import { iconBtn } from "@/editor/toolbar";
import { Fold, Slider } from "../controls";
import type { Edit } from "./edit";

const nameOf = (e: Effect) => EFFECTS.find((x) => x.id === e.type)!.name;

// the effects a clip has on, in the order they are laid over it
export function EffectProps({
  clip,
  live,
  set,
  onMore,
}: Edit & { clip: Footage; onMore: () => void }) {
  const list = clip.effects ?? [];
  const to = (type: Effect["type"], amount: number) => ({
    effects: list.map((e) => (e.type === type ? { ...e, amount } : e)),
  });
  return (
    <Fold title="Effects" set={!!list.length}>
      {list.map((e) => (
        <div key={e.type} className="flex items-center gap-1 [&_label]:w-19 [&_label]:truncate">
          <Slider
            label={nameOf(e)}
            value={e.amount}
            max={100}
            onLive={(v) => live(to(e.type, v))}
            onCommit={(v) => set(`${nameOf(e)} strength`, to(e.type, v))}
          />
          <button
            type="button"
            aria-label={`Remove ${nameOf(e)}`}
            title={`Remove ${nameOf(e)}`}
            onClick={() => {
              const left = list.filter((x) => x !== e);
              set("Remove effect", { effects: left.length ? left : (null as never) });
            }}
            className={iconBtn}
          >
            <X size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          </button>
        </div>
      ))}
      <Button className="w-full" onClick={onMore}>
        {list.length ? "Add another" : "Choose an effect"}
      </Button>
    </Fold>
  );
}
