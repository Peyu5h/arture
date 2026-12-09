"use client";

import { cn, Kbd } from "@arture/ui";
import { type ReactNode, useEffect, useState } from "react";
import { setTheme, THEMES, type Theme, themeName } from "@/lib/theme";

const SWATCH: Record<Theme, [string, string]> = {
  graphite: ["#fcfcfd", "#3d83f3"],
  paper: ["#f7f4ec", "#3f3a2e"],
  ink: ["#ffffff", "#000000"],
  slate: ["#f6f8fb", "#334155"],
  cobalt: ["#f7f9fd", "#2f5fe0"],
  citron: ["#fbfbf2", "#c5e83c"],
};
const KEYS = [
  ["V", "Select"],
  ["F", "Frame"],
  ["R", "Rectangle"],
  ["O", "Ellipse"],
  ["T", "Text"],
  ["H", "Hand"],
  ["⌘ Z", "Undo"],
  ["⇧ 1", "Zoom to fit"],
];
const SAVES = [
  ["Moved headline", "just now"],
  ["Changed fill to #F7B733", "1 min ago"],
  ["Added ellipse", "2 min ago"],
  ["Created Launch poster", "3 min ago"],
];

function Cell({
  className,
  title,
  line,
  planned,
  children,
}: {
  className?: string;
  title: string;
  line: string;
  planned?: boolean;
  children: ReactNode;
}) {
  return (
    <li className={cn("flex flex-col rounded-lg border border-border bg-surface p-6", className)}>
      <div className="min-h-40 flex-1">{children}</div>
      <p className="mt-6 flex items-center gap-2 font-medium text-base">
        {title}
        {planned && (
          <span className="inline-flex h-5 items-center rounded-sm bg-surface-active px-1.5 font-medium text-2xs text-fg-muted">
            Planned
          </span>
        )}
      </p>
      <p className="mt-1 text-fg-muted">{line}</p>
    </li>
  );
}

export function Bento() {
  const [theme, setT] = useState<Theme>();
  useEffect(() => setT((document.documentElement.dataset.theme as Theme) ?? "graphite"), []);
  return (
    <section id="details" aria-labelledby="bento-title" className="mx-auto max-w-6xl px-6 py-24">
      <p className="font-mono text-fg-subtle text-xs">04 / Details</p>
      <h2 id="bento-title" className="mt-4 max-w-2xl text-balance font-semibold text-4xl">
        Small things, done properly.
      </h2>
      <ul className="mt-12 grid gap-4 md:grid-cols-12">
        <Cell
          className="md:col-span-7"
          title="Saves as you work"
          line="Every edit lands on this device right away. No account needed to start."
        >
          <ul className="divide-y divide-border rounded-md border border-border bg-bg text-xs">
            {SAVES.map(([what, when], i) => (
              <li key={what} className="flex h-9 items-center gap-3 px-3">
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    i === 0 ? "bg-success" : "bg-border-strong",
                  )}
                />
                <span className={i === 0 ? "text-fg" : "text-fg-muted"}>{what}</span>
                <span className="ml-auto text-fg-subtle tabular-nums">{when}</span>
              </li>
            ))}
          </ul>
        </Cell>
        <Cell
          className="md:col-span-5"
          title="Six themes, light and dark"
          line="Try one. This page switches with it, and so does the app."
        >
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={theme === t}
                onClick={() => {
                  setTheme(t);
                  setT(t);
                }}
                className={cn(
                  "flex h-16 flex-col justify-between rounded-md border p-2 text-left text-xs transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-ring",
                  theme === t ? "border-selection" : "border-border hover:border-border-strong",
                )}
                style={{ background: SWATCH[t][0], color: "#18181b" }}
              >
                <span className="size-3 rounded-full" style={{ background: SWATCH[t][1] }} />
                {themeName(t)}
              </button>
            ))}
          </div>
        </Cell>
        <Cell
          className="md:col-span-5"
          title="Keyboard first"
          line="Single-key tools and the shortcuts you already know from other editors."
        >
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            {KEYS.map(([k, label]) => (
              <li key={label} className="flex items-center justify-between gap-2">
                <span className="text-fg-muted">{label}</span>
                <Kbd>{k}</Kbd>
              </li>
            ))}
          </ul>
        </Cell>
        <Cell
          className="md:col-span-7"
          title="Open by design"
          line="An API and MCP server so your own agents can read and edit designs with the same operations."
          planned
        >
          <pre className="overflow-x-auto rounded-md border border-border bg-bg p-4 text-xs leading-5">
            <code>
              <span className="text-fg-subtle">
                {"// one validated operation, same as the editor\n"}
              </span>
              {"await arture.applyOps(doc, [\n  { op: "}
              <span className="text-link">"update"</span>
              {", id: "}
              <span className="text-link">"headline"</span>
              {",\n    props: { text: "}
              <span className="text-link">"Festival of sweets"</span>
              {" } },\n]);"}
            </code>
          </pre>
        </Cell>
      </ul>
    </section>
  );
}
