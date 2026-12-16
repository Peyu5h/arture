import { cn } from "@arture/ui";

// traced from the original Arture monogram; drawn in ink
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="30 63 985 630" aria-hidden="true" className={cn("h-4 w-auto text-fg", className)}>
      <path
        fill="currentColor"
        d="M391 68 752 693H585L391 357 197 693H30ZM391 535 483 693H300ZM486 63H800A217 217 0 0 1 890 476L1015 693H848L652 351H800A71.5 71.5 0 0 0 800 208H569Z"
      />
    </svg>
  );
}

// serif: the marketing wordmark, set in the heading face at the mark's height
export function Logo({ className, serif }: { className?: string; serif?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2",
        serif ? "font-display text-[1.6rem] leading-none" : "font-semibold tracking-tight",
        className,
      )}
    >
      <LogoMark />
      {serif ? <span className="-mb-[0.12em]">Arture</span> : "Arture"}
    </span>
  );
}
