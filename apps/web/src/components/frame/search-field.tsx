import { cn, Input } from "@arture/ui";
import { Search } from "lucide-react";

// the search that stays at the top of a panel
export function SearchField({
  label,
  value,
  onChange,
  placeholder = label,
  className,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("sticky top-0 z-10 bg-surface p-3", className)}>
      <div className="relative">
        <Search
          size={14}
          strokeWidth={1.5}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-fg-subtle"
        />
        <Input
          type="search"
          aria-label={label}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="pl-7"
        />
      </div>
    </div>
  );
}
