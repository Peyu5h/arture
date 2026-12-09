import { cn } from "@arture/ui";

// traced from the original Arture monogram; brand blue in every theme
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="30 63 985 630"
      aria-hidden="true"
      className={cn("h-4 w-auto text-brand", className)}
    >
      <path
        fill="currentColor"
        d="M391 68 752 693H585L391 357 197 693H30ZM391 535 483 693H300ZM486 63H800A217 217 0 0 1 890 476L1015 693H848L652 351H800A71.5 71.5 0 0 0 800 208H569Z"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <LogoMark />
      Arture
    </span>
  );
}
