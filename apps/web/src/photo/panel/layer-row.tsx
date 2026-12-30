import { change, type Layer } from "@arture/photo";
import { cn } from "@arture/ui";
import { CornerLeftDown, Eye, EyeOff, Lock, LockOpen } from "lucide-react";
import type { ReactNode } from "react";
import type { Session } from "../session";
import { LayerPicture } from "./layer-picture";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

export const NAME_FIELD = "photo-layer-name";

// one layer: whether it is seen, its picture, its mask, its name and its lock
export function LayerRow({ s, l }: { s: Session; l: Layer }) {
  const naming = s.naming === l.id;
  const mask = s.photo.mask(l.id);
  const here = s.active === l.id;
  const set = (patch: Partial<Layer>) => change(s.photo, l.id, patch);
  return (
    <>
      <Toggle
        label={l.visible ? "Hide" : "Show"}
        of={l.name}
        on={!l.visible}
        always
        onClick={() => set({ visible: !l.visible })}
        Icon={l.visible ? Eye : EyeOff}
      />
      {l.clip && (
        <CornerLeftDown
          {...ic}
          size={12}
          aria-hidden={false}
          aria-label="Clipped to the layer below"
        />
      )}
      <Side
        label={`${l.name}, its picture`}
        on={here && s.side === "pixels"}
        dim={!l.visible}
        onClick={() => s.pick(l.id)}
      >
        <LayerPicture s={s} layer={l} on="pixels" />
      </Side>
      {mask && (
        <Side
          label={`${l.name}, its mask`}
          on={here && s.side === "mask"}
          dim={!!l.maskOff}
          onClick={() => s.pick(l.id, "mask")}
        >
          <LayerPicture s={s} layer={l} on="mask" />
        </Side>
      )}
      {naming ? (
        <input
          id={NAME_FIELD}
          aria-label="Layer name"
          // biome-ignore lint/a11y/noAutofocus: naming starts from a double click on this row
          autoFocus
          defaultValue={l.name}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={(e) => {
            const name = e.target.value.trim().slice(0, 120);
            if (name && name !== l.name) set({ name });
            s.set("naming", null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") e.currentTarget.value = l.name;
            if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
          }}
          className="h-6 min-w-0 flex-1 rounded-xs border border-ring bg-surface px-1 text-xs outline-none"
        />
      ) : (
        <button
          type="button"
          aria-pressed={here}
          onClick={() => s.pick(l.id)}
          onDoubleClick={() => s.set("naming", l.id)}
          className={cn(
            "h-full min-w-0 flex-1 truncate rounded-xs text-left focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2",
            !l.visible && "opacity-50",
          )}
        >
          {l.name}
        </button>
      )}
      <Toggle
        label={l.locked ? "Unlock" : "Lock"}
        of={l.name}
        on={l.locked}
        onClick={() => set({ locked: !l.locked })}
        Icon={l.locked ? Lock : LockOpen}
      />
    </>
  );
}

const Side = ({
  label,
  on,
  dim,
  onClick,
  children,
}: {
  label: string;
  on: boolean;
  dim: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-label={label}
    aria-pressed={on}
    onClick={onClick}
    className={cn(
      "grid size-8 shrink-0 place-items-center overflow-hidden rounded-xs bg-canvas ring-1 ring-border focus-visible:outline-2 focus-visible:outline-ring",
      on && "ring-2 ring-fg",
      dim && "opacity-40",
    )}
  >
    {children}
  </button>
);

const Toggle = ({
  label,
  of,
  on,
  always,
  onClick,
  Icon,
}: {
  label: string;
  of: string;
  on: boolean;
  always?: boolean;
  onClick: () => void;
  Icon: typeof Eye;
}) => (
  <button
    type="button"
    aria-label={`${label} ${of}`}
    title={label}
    onClick={onClick}
    className={cn(
      "grid size-6 shrink-0 place-items-center rounded-xs hover:bg-surface-active focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-ring",
      !on && !always && "opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100",
    )}
  >
    <Icon size={13} strokeWidth={1.5} aria-hidden />
  </button>
);
