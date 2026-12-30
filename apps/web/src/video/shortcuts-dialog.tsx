import { Dialog, DialogContent, DialogTrigger, Kbd, Tooltip } from "@arture/ui";
import { Keyboard } from "lucide-react";
import { keyLabel } from "@/editor/key-label";
import { iconBtn } from "@/editor/toolbar";
import { COMMANDS } from "./commands";

const GROUPS = ["Playback", "Edit", "Picture", "View"] as const;
// what the picture does with keys once something on it has been pressed
const PICTURE = [
  ["Edit the text", "Enter"],
  ["Crop footage", "Double click"],
  ["Move by a pixel", "←↑↓→"],
  ["Move by ten", "Shift ←↑↓→"],
  ["Choose several", "Shift click"],
  ["Move without snapping", "Mod drag"],
] as const;

export function ShortcutsButton() {
  return (
    <Dialog>
      <Tooltip label="Keyboard shortcuts">
        <DialogTrigger aria-label="Keyboard shortcuts" className={`${iconBtn} max-md:hidden`}>
          <Keyboard size={16} strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
        </DialogTrigger>
      </Tooltip>
      <DialogContent title="Keyboard shortcuts" size="lg">
        <div className="-mx-1 max-h-[70dvh] overflow-y-auto px-1">
          <div className="columns-2 gap-8 max-sm:columns-1">
            {GROUPS.map((g) => (
              <Keys
                key={g}
                title={g}
                rows={COMMANDS.flatMap((c) =>
                  c.group === g && c.keys ? [[c.label, c.keys] as const] : [],
                )}
              />
            ))}
            <Keys title="On the picture" rows={PICTURE} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const Keys = ({ title, rows }: { title: string; rows: readonly (readonly [string, string])[] }) => (
  <section className="mb-4">
    <h3 className="mb-1 break-after-avoid text-fg-muted text-xs">{title}</h3>
    <dl>
      {rows.map(([label, keys]) => (
        <div key={label} className="flex h-7 break-inside-avoid items-center justify-between gap-4">
          <dt>{label}</dt>
          <dd>
            <Kbd>{keyLabel(keys)}</Kbd>
          </dd>
        </div>
      ))}
    </dl>
  </section>
);
