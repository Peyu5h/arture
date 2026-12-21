import { cn } from "@arture/ui";

// a named collaborator cursor: ink for people, vermilion for the agent
export function Pointer({ label, agent }: { label: string; agent?: boolean }) {
  return (
    <span className="flex items-start gap-0.5">
      <svg
        viewBox="0 0 16 16"
        aria-hidden
        className={cn("size-4", agent ? "text-brand" : "text-fg")}
      >
        <path d="M2 1.5 13.5 7 8 8.2 5.6 13.6Z" fill="currentColor" stroke="#fff" strokeWidth="1" />
      </svg>
      <span
        className={cn(
          "mt-3 rounded-sm px-1.5 py-0.5 font-medium text-2xs",
          agent ? "bg-[#b3341b] text-white" : "bg-fg text-bg",
        )}
      >
        {label}
      </span>
    </span>
  );
}
