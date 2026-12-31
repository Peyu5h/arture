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
import { Blend as BlendIcon, Copy, ImagePlus, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CommandItems } from "@/components/command-items";
import { keyLabel } from "@/editor/key-label";
import { Slider } from "@/editor/slider";
import { iconBtn } from "@/editor/toolbar";
import { command } from "../commands";
import { can } from "../commands/command";
import { LAYER_ACTIONS, PhotoMenu } from "../menu";
import type { Session } from "../session";
import { LayerRow } from "./layer-row";

const ic = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const DRAG = "application/x-arture-photo-layer";
const named = (b: Blend) => (b[0]!.toUpperCase() + b.slice(1)).replace("-", " ");

export function Layers({ s, onImport }: { s: Session; onImport: () => void }) {
  const layers = [...s.photo.layers].reverse();
  const { layer } = s;
  return (
    <section aria-label="Layers" className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-9 shrink-0 items-center justify-between pr-1 pl-3">
        <h2 className="font-medium text-xs max-lg:sr-only">Layers</h2>
        <div className="ml-auto flex">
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

const NEW = ["new-paint", "new-fill", "new-adjust"];
function AddMenu({ s, onImport }: { s: Session; onImport: () => void }) {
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
        <CommandItems ctx={s} find={command} ids={NEW} Item={MenuItem} Line={MenuSeparator} />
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
    <PhotoMenu
      s={s}
      label="Layer actions"
      ids={LAYER_ACTIONS}
      onAim={(e) => {
        const row = (e.target as HTMLElement).closest<HTMLElement>("[data-id]");
        if (row && row.dataset.id !== s.active) s.pick(row.dataset.id!);
      }}
    >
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
            <LayerRow s={s} l={l} />
          </li>
        ))}
      </ul>
    </PhotoMenu>
  );
}
