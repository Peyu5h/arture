import { corners, textOf } from "@arture/pdf";
import { cn, Tooltip, toast } from "@arture/ui";
import { Copy, Highlighter, Strikethrough, Underline } from "lucide-react";
import { useEffect, useRef } from "react";
import { iconBtn } from "@/editor/toolbar";
import type { PdfSession } from "./session";
import { markWords } from "./tool/gesture";
import { useSession } from "./use-session";

const MARKS = [
  ["highlight", "Highlight", Highlighter],
  ["underline", "Underline", Underline],
  ["strike", "Strike out", Strikethrough],
] as const;
const ic = { size: 15, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

// what can be done with chosen words, above the first of them
export function WordsBar({ s }: { s: PdfSession }) {
  useSession(s);
  const ref = useRef<HTMLDivElement>(null);
  const { picked, own, vp } = s;
  const shown = picked.length > 0 && !own;
  useEffect(() => {
    if (!shown || !vp) return;
    return vp.onPaint(() => {
      const el = ref.current;
      const [first] = s.picked;
      if (!el || !first) return;
      const spots = corners(first);
      const { x, y, zoom } = vp.view;
      const left = (Math.min(...spots.map((p) => p.x)) - x) * zoom;
      const top = (Math.min(...spots.map((p) => p.y)) - y) * zoom - el.offsetHeight - 8;
      const most = vp.canvas.clientWidth - el.offsetWidth - 8;
      el.style.transform = `translate(${Math.round(Math.max(8, Math.min(left, most)))}px, ${Math.round(Math.max(8, top))}px)`;
    });
  }, [s, vp, shown]);
  if (!shown) return null;
  const copy = () =>
    navigator.clipboard.writeText(textOf(picked)).then(
      () => toast("Copied"),
      () => toast("The browser did not allow copying"),
    );
  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label="Chosen words"
      className="absolute top-0 left-0 z-10 flex items-center gap-0.5 rounded-md border border-border bg-surface p-0.5"
    >
      <Tooltip label="Copy" keys="Mod C">
        <button
          type="button"
          aria-label="Copy"
          onClick={() => void copy()}
          className={cn(iconBtn, "size-7")}
        >
          <Copy {...ic} />
        </button>
      </Tooltip>
      {MARKS.map(([tool, label, Icon]) => (
        <Tooltip key={tool} label={label}>
          <button
            type="button"
            aria-label={label}
            onClick={() => markWords(s, tool, picked)}
            className={cn(iconBtn, "size-7")}
          >
            <Icon {...ic} />
          </button>
        </Tooltip>
      ))}
    </div>
  );
}
