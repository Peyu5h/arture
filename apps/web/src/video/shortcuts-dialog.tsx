import { Dialog, DialogContent, DialogTrigger, Kbd, Tooltip } from "@arture/ui";
import { Keyboard } from "lucide-react";
import { iconBtn } from "@/editor/toolbar";
import { COMMANDS } from "./commands";
import { keyLabel } from "./keys";

const GROUPS = ["Playback", "Edit", "View"] as const;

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
          {GROUPS.map((g) => (
            <section key={g} className="mb-4 break-inside-avoid">
              <h3 className="mb-1 text-fg-muted text-xs">{g}</h3>
              <dl>
                {COMMANDS.filter((c) => c.group === g && c.keys).map((c) => (
                  <div key={c.id} className="flex h-7 items-center justify-between gap-4">
                    <dt>{c.label}</dt>
                    <dd>
                      <Kbd>{keyLabel(c.keys)}</Kbd>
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
