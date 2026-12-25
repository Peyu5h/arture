import { cn } from "@arture/ui";
import { Bold } from "lucide-react";
import { FontPicker } from "@/editor/font-picker";
import { iconBtn } from "@/editor/toolbar";

type Type = { font: string; weight: number };

export function Typeface({
  font,
  weight,
  onSet,
}: Type & { onSet: (label: string, p: Partial<Type>) => void }) {
  const bold = weight >= 600;
  return (
    <div className="flex items-center gap-1 [&>button:first-child]:w-full [&>button:first-child]:flex-1">
      <FontPicker
        value={font}
        onPick={(f) => onSet("Font", { font: f.family, weight: f.weight })}
      />
      <button
        type="button"
        aria-label="Bold"
        aria-pressed={bold}
        onClick={() => onSet("Bold", { weight: bold ? 400 : 700 })}
        className={cn(iconBtn, "size-7", bold && "bg-surface-active")}
      >
        <Bold size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
      </button>
    </div>
  );
}
