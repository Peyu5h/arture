import { Dialog, DialogContent, DialogTrigger, Kbd, Tooltip } from "@arture/ui";
import { Keyboard } from "lucide-react";
import { keyLabel } from "@/editor/key-label";
import { iconBtn } from "@/editor/toolbar";

const GROUPS: Record<string, [string, string][]> = {
  Move: [
    ["To the edge of what is filled", "Mod Arrows"],
    ["Choose more", "Shift Arrows"],
    ["First cell of the sheet", "Mod Home"],
    ["Last cell in use", "Mod End"],
    ["Next sheet", "Mod PageDown"],
    ["Whole column", "Ctrl Space"],
    ["Whole row", "Shift Space"],
    ["Everything", "Mod A"],
  ],
  Type: [
    ["Edit the cell", "F2"],
    ["New line in the cell", "Alt Enter"],
    ["Into every chosen cell", "Mod Enter"],
    ["Fix a reference with $", "F4"],
    ["Fill down", "Mod D"],
    ["Fill right", "Mod R"],
    ["Sum", "Alt ="],
    ["Today", "Mod ;"],
    ["The time", "Mod Shift ;"],
  ],
  Change: [
    ["Undo", "Mod Z"],
    ["Redo", "Mod Shift Z"],
    ["Paste values only", "Mod Shift V"],
    ["Insert rows or columns", "Mod Alt ="],
    ["Delete rows or columns", "Mod Alt -"],
    ["Filter", "Mod Shift L"],
    ["Find", "Mod F"],
    ["Find and replace", "Mod H"],
  ],
  Look: [
    ["Bold", "Mod B"],
    ["Italic", "Mod I"],
    ["Underline", "Mod U"],
    ["Strike through", "Mod 5"],
    ["Number", "Mod Shift 1"],
    ["Date", "Mod Shift 3"],
    ["Currency", "Mod Shift 4"],
    ["Percent", "Mod Shift 5"],
  ],
};

export function ShortcutsButton() {
  return (
    <Dialog>
      <Tooltip label="Keyboard shortcuts">
        <DialogTrigger aria-label="Keyboard shortcuts" className={`${iconBtn} max-md:hidden`}>
          <Keyboard size={16} strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
        </DialogTrigger>
      </Tooltip>
      <DialogContent title="Keyboard shortcuts" size="lg">
        <div className="columns-2 gap-8 max-sm:columns-1">
          {Object.entries(GROUPS).map(([group, keys]) => (
            <section key={group} className="mb-4 break-inside-avoid">
              <h3 className="mb-1 text-fg-muted text-xs">{group}</h3>
              <dl>
                {keys.map(([label, k]) => (
                  <div key={label} className="flex h-7 items-center justify-between gap-4">
                    <dt>{label}</dt>
                    <dd>
                      <Kbd>{keyLabel(k)}</Kbd>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
