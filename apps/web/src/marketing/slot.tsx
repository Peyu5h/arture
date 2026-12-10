import { cn } from "@arture/ui";
import { ImageIcon } from "lucide-react";

// image placeholder in the editor's own language (hatch plus a file label).
// drop the real file at public/landing/<name> and pass src to swap it in.
export function Slot({
  name,
  src,
  alt = "",
  bare,
  className,
}: {
  name: string;
  src?: string;
  alt?: string;
  bare?: boolean;
  className?: string;
}) {
  // biome-ignore lint/performance/noImgElement: fixed-size demo art, sized by its slot
  if (src) return <img src={src} alt={alt} className={cn("size-full object-cover", className)} />;
  return (
    <div data-slot={name} className={cn("slot grid size-full place-items-center", className)}>
      {!bare && (
        <span className="flex items-center gap-1.5 bg-bg px-1.5 py-0.5 font-mono text-2xs text-fg-subtle">
          <ImageIcon size={12} strokeWidth={1.5} absoluteStrokeWidth /> {name}
        </span>
      )}
    </div>
  );
}
