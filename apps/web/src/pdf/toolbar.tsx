import { cn, Tooltip } from "@arture/ui";
import { ImagePlus, Signature } from "lucide-react";
import { iconBtn } from "@/editor/toolbar";
import type { PdfSession } from "./session";
import { TOOLS } from "./tools";
import { useSession } from "./use-session";

const ic = { size: 17, strokeWidth: 1.25, absoluteStrokeWidth: true, "aria-hidden": true } as const;
const Line = () => <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />;

export function Toolbar({ s, onPicture }: { s: PdfSession; onPicture: () => void }) {
  useSession(s);
  return (
    <div
      role="toolbar"
      aria-label="Tools"
      className="flex h-11 shrink-0 items-center gap-0.5 overflow-x-auto border-border border-b bg-surface px-2 [scrollbar-width:none] md:justify-center"
    >
      {TOOLS.map((group, i) => (
        <div key={group[0]!.id} className="flex shrink-0 items-center gap-0.5">
          {i > 0 && <Line />}
          {group.map(({ id, label, key, Icon }) => (
            <Tooltip key={id} label={label} keys={key}>
              <button
                type="button"
                aria-label={label}
                aria-pressed={s.tool === id}
                onClick={() => s.use(id)}
                className={cn(
                  iconBtn,
                  s.tool === id && "bg-accent text-accent-fg hover:bg-accent-hover",
                )}
              >
                <Icon {...ic} />
              </button>
            </Tooltip>
          ))}
        </div>
      ))}
      <Line />
      <Tooltip label="Sign" keys="S">
        <button
          type="button"
          aria-label="Sign"
          onClick={() => s.set("signing", "here")}
          className={cn(iconBtn, "shrink-0")}
        >
          <Signature {...ic} />
        </button>
      </Tooltip>
      <Tooltip label="Add a picture">
        <button
          type="button"
          aria-label="Add a picture"
          onClick={onPicture}
          className={cn(iconBtn, "shrink-0")}
        >
          <ImagePlus {...ic} />
        </button>
      </Tooltip>
    </div>
  );
}
