import type { Ref } from "react";

export const MAIN = "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-canvas";

export function CanvasSkeleton({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} aria-busy className="absolute inset-0 grid place-items-center">
      <div className="aspect-square w-1/2 max-w-[480px] animate-pulse rounded-xs bg-surface-hover" />
    </div>
  );
}

export function PanelSkeleton() {
  return (
    <div aria-busy className="space-y-3 p-3">
      {[60, 100, 80].map((w) => (
        <div
          key={w}
          className="h-4 animate-pulse rounded-xs bg-surface-hover"
          style={{ width: `${w}%` }}
        />
      ))}
    </div>
  );
}
