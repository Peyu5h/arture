"use client";

import { type Engine, type LintIssue, lint } from "@arture/engine";
import { cn } from "@arture/ui";
import { useEffect, useState } from "react";

let measure: CanvasRenderingContext2D | null = null;
// without a document (unit tests) lint falls back to estimated text widths
export const measureContext = () => {
  if (typeof document === "undefined") return undefined;
  measure ??= document.createElement("canvas").getContext("2d");
  return measure ?? undefined;
};

// the design rules, measured with the same text layout the canvas draws
export function checkDesign(engine: Engine, pageId: string) {
  return lint(engine.store, pageId, measureContext());
}

export function DesignCheck({
  engine,
  pageId,
  of,
}: {
  engine: Engine;
  pageId: string;
  // only what is wrong with this layer, and nothing when all is well
  of?: string;
}) {
  const [all, setIssues] = useState<LintIssue[] | null>(null);
  useEffect(() => {
    let t = 0;
    const run = () => {
      clearTimeout(t);
      t = window.setTimeout(() => setIssues(checkDesign(engine, pageId)), 250);
    };
    run();
    const off = engine.store.subscribe(run);
    document.fonts.addEventListener("loadingdone", run);
    return () => {
      clearTimeout(t);
      off();
      document.fonts.removeEventListener("loadingdone", run);
    };
  }, [engine, pageId]);

  const issues = all && of ? all.filter((i) => i.id === of) : all;
  if (of && !issues?.length) return null;
  const errors = issues?.filter((i) => i.severity === "error").length ?? 0;
  return (
    <section aria-label="Design check" className="border-border border-b p-3">
      <h3 className="mb-2 flex items-baseline justify-between font-medium text-xs">
        Design check
        {issues && issues.length > 0 && (
          <span className="font-normal text-fg-muted tabular-nums">
            {errors ? `${errors} to fix` : ""}
            {errors > 0 && issues.length > errors ? ", " : ""}
            {issues.length > errors ? `${issues.length - errors} to consider` : ""}
          </span>
        )}
      </h3>
      {!issues ? (
        <span aria-busy className="block h-4 w-32 animate-pulse rounded-xs bg-surface-hover" />
      ) : issues.length === 0 ? (
        <p className="text-fg-muted text-xs">No issues found.</p>
      ) : (
        <ul className="-mx-1 max-h-48 space-y-px overflow-y-auto">
          {issues.map((i) => (
            <li key={`${i.id}-${i.kind}`}>
              <button
                type="button"
                disabled={i.id === pageId}
                onClick={() => engine.select([i.id])}
                className="flex w-full items-start gap-2 rounded-sm px-1 py-1 text-left text-xs hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-ring active:bg-surface-active disabled:pointer-events-none"
              >
                <span
                  role="img"
                  aria-label={i.severity === "error" ? "Fix" : "Consider"}
                  className={cn(
                    "mt-1 size-1.5 shrink-0 rounded-full",
                    i.severity === "error" ? "bg-danger" : "bg-warning",
                  )}
                />
                <span className="min-w-0 text-fg-muted">{i.message}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
