import { BLENDS, type Blend, change, type Layer, reorder } from "@arture/photo";
import {
  cn,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@arture/ui";
import {
  Blend as BlendIcon,
  Brush,
  Copy,
  CornerLeftDown,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  LockOpen,
  PaintBucket,
  Plus,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { keyLabel } from "@/editor/key-label";
import { Slider } from "@/editor/slider";
import { iconBtn } from "@/editor/toolbar";
import { can, command } from "../commands";
import type { Session } from "../session";
import { LayerPicture } from "./layer-picture";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const DRAG = "application/x-arture-photo-layer";
const named = (b: Blend) => (b[0]!.toUpperCase() + b.slice(1)).replace("-", " ");

export function Layers({ s, onImport }: { s: Session; onImport: () => void }) {
  const layers = [...s.photo.layers].reverse();
  const { layer } = s;
  return (
    <section aria-label="Layers" className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-9 shrink-0 items-center justify-between pr-1 pl-3">
        <h2 className="font-medium text-xs">Layers</h2>
        <div className="flex">
          <Do s={s} id="mask" Icon={BlendIcon} />
          <Do s={s} id="duplicate" Icon={Copy} />
          <Do s={s} id="remove" Icon={Trash2} />
          <AddMenu s={s} onImport={onImport} />
        </div>
      </div>
      {layer && <LayerProps s={s} layer={layer} />}
      <List s={s} layers={layers} />
    </section>
  );
}

function Do({ s, id, Icon }: { s: Session; id: string; Icon: typeof Copy }) {
  const c = command(id);
  return (
    <button
      type="button"
      aria-label={c.label}
      title={[c.label, keyLabel(c.keys)].filter(Boolean).join("  ")}
      disabled={!can(s, c)}
      onClick={() => c.run(s)}
      className={cn(iconBtn, "size-7")}
    >
      <Icon {...ic} />
    </button>
  );
}

function AddMenu({ s, onImport }: { s: Session; onImport: () => void }) {
  const item = (id: string, Icon: typeof Copy) => {
    const c = command(id);
    return (
      <MenuItem disabled={!can(s, c)} shortcut={keyLabel(c.keys)} onSelect={() => c.run(s)}>
        <Icon {...ic} />
        {c.label.replace("New ", "").replace(/^./, (a) => a.toUpperCase())}
      </MenuItem>
    );
  };
  return (
    <Menu>
      <MenuTrigger
        aria-label="New layer"
        title="New layer"
        disabled={s.photo.empty}
        className={cn(iconBtn, "size-7")}
      >
        <Plus {...ic} />
      </MenuTrigger>
      <MenuContent align="end">
        <MenuItem onSelect={onImport}>
          <ImagePlus {...ic} />
          Picture from this device
        </MenuItem>
        <MenuSeparator />
        {item("new-paint", Brush)}
        {item("new-fill", PaintBucket)}
        {item("new-adjust", SlidersHorizontal)}
      </MenuContent>
    </Menu>
  );
}

function LayerProps({ s, layer }: { s: Session; layer: Layer }) {
  return (
    <div className="space-y-1.5 border-border border-b px-3 pb-2.5">
      <Select
        value={layer.blend}
        onValueChange={(blend) => change(s.photo, layer.id, { blend: blend as Blend })}
      >
        <SelectTrigger aria-label="Blend mode" className="h-7 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {BLENDS.map((b) => (
            <SelectItem key={b} value={b}>
              {named(b)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Slider
        label="Opacity"
        min={0}
        max={100}
        value={Math.round(layer.opacity * 100)}
        onMove={(v) => s.try(layer.id, { opacity: v / 100 })}
        onChange={(v) => {
          s.try(null);
          change(s.photo, layer.id, { opacity: v / 100 });
        }}
      />
    </div>
  );
}

function List({ s, layers }: { s: Session; layers: Layer[] }) {
  const [over, setOver] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const { active } = s;
  useEffect(() => {
    const row = active && list.current?.querySelector(`[data-id="${CSS.escape(active)}"]`);
    if (row) row.scrollIntoView({ block: "nearest" });
  }, [active]);
  const drop = (id: string, on: Layer) => {
    const order = s.photo.layers.map((l) => l.id).filter((i) => i !== id);
    // rows run from the top down: dropped on a row it goes over it
    if (id !== on.id) reorder(s.photo, id, order.indexOf(on.id) + 1);
  };
  return (
    <ul ref={list} className="min-h-0 flex-1 overflow-y-auto p-1.5">
      {layers.map((l) => (
        <li
          key={l.id}
          data-id={l.id}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData(DRAG, l.id);
            e.dataTransfer.effectAllowed = "move";
          }}
          onDragOver={(e) => {
            if (!e.dataTransfer.types.includes(DRAG)) return;
            e.preventDefault();
            setOver(l.id);
          }}
          onDragLeave={() => setOver((o) => (o === l.id ? null : o))}
          onDrop={(e) => {
            const id = e.dataTransfer.getData(DRAG);
            if (!id) return;
            e.preventDefault();
            setOver(null);
            drop(id, l);
          }}
          className={cn(
            "group flex h-10 items-center gap-1.5 rounded-sm px-1 text-xs",
            over === l.id && "shadow-[inset_0_2px_0_var(--selection)]",
            active === l.id
              ? "bg-selection/12 text-fg"
              : "text-fg-muted hover:bg-surface-hover hover:text-fg",
          )}
        >
          <Row s={s} l={l} />
        </li>
      ))}
    </ul>
  );
}

function Row({ s, l }: { s: Session; l: Layer }) {
  const [naming, setNaming] = useState(false);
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
          aria-label="Layer name"
          // biome-ignore lint/a11y/noAutofocus: naming starts from a double click on this row
          autoFocus
          defaultValue={l.name}
          onFocus={(e) => e.currentTarget.select()}
          onBlur={(e) => {
            const name = e.target.value.trim().slice(0, 120);
            if (name && name !== l.name) set({ name });
            setNaming(false);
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
          onDoubleClick={() => setNaming(true)}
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
  children: React.ReactNode;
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
