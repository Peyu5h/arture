"use client";

import { Button, Kbd, NumberField, SegmentedControl, Tooltip } from "@arture/ui";
import { AlignLeft, Bold, Plus, Trash2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { ModeSwitch, PaletteSwitch } from "@/components/theme-switch";
import { THEMES } from "@/lib/theme";
import { Overlays } from "./overlays";

const VARIANTS = ["primary", "secondary", "ghost", "subtle", "danger", "link"] as const;
const SIZES = ["xs", "sm", "md", "lg"] as const;
const SWATCHES = [
  "bg",
  "bg-subtle",
  "surface",
  "surface-raised",
  "surface-hover",
  "surface-active",
  "surface-selected",
  "border",
  "border-strong",
  "fg",
  "fg-muted",
  "fg-subtle",
  "accent",
  "highlight",
  "selection",
  "ring",
  "danger",
  "warning",
  "success",
  "canvas",
] as const;

export function Gallery() {
  const [n, setN] = useState(120);
  const [align, setAlign] = useState<"left" | "center" | "right">("left");
  return (
    <div className="min-h-dvh bg-bg text-fg">
      <header className="sticky top-0 z-(--z-panel) flex h-12 items-center gap-4 border-border border-b bg-bg px-6">
        <h1 className="font-medium text-sm">Design system</h1>
        <div className="ml-auto flex items-center gap-3">
          <PaletteSwitch themes={THEMES} />
          <ModeSwitch />
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-10 px-6 py-10">
        <Block title="Colour roles">
          <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {SWATCHES.map((s) => (
              <li key={s} className="space-y-1">
                <div
                  className="h-10 rounded-sm border border-border"
                  style={{ background: `var(--${s === "canvas" ? "canvas-bg" : s})` }}
                />
                <p className="font-mono text-2xs text-fg-muted">--{s}</p>
              </li>
            ))}
          </ul>
        </Block>

        <Block title="Type">
          <div className="space-y-2">
            <p className="font-semibold text-4xl">Display 40</p>
            <p className="font-semibold text-xl">Title 20</p>
            <p className="text-base">Body 14 for dialogs and documents.</p>
            <p className="text-sm">UI body 13, the default for app chrome.</p>
            <p className="text-fg-muted text-xs">Label 12, muted</p>
            <p className="font-mono text-2xs text-fg-subtle tabular-nums">
              MONO 11 · 1080 × 1920 · #3B82F6
            </p>
          </div>
        </Block>

        <Block title="Buttons">
          <div className="space-y-3">
            {VARIANTS.map((v) => (
              <div key={v} className="flex flex-wrap items-center gap-2">
                <span className="w-20 font-mono text-2xs text-fg-subtle">{v}</span>
                {SIZES.map((s) => (
                  <Button key={s} variant={v} size={s}>
                    Button {s}
                  </Button>
                ))}
                <Button variant={v} disabled>
                  Disabled
                </Button>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <span className="w-20 font-mono text-2xs text-fg-subtle">icon</span>
              <Tooltip label="Add" keys="A">
                <Button size="icon" aria-label="Add">
                  <Plus size={16} strokeWidth={1.5} />
                </Button>
              </Tooltip>
              <Tooltip label="Delete" keys="⌫">
                <Button size="icon" variant="ghost" aria-label="Delete">
                  <Trash2 size={16} strokeWidth={1.5} />
                </Button>
              </Tooltip>
            </div>
          </div>
        </Block>

        <Block title="Controls">
          <div className="flex flex-wrap items-center gap-6">
            <div className="w-40">
              <NumberField label="W" value={n} min={1} onCommit={setN} />
            </div>
            <SegmentedControl
              label="Alignment"
              value={align}
              onChange={setAlign}
              items={[
                { value: "left", label: "Left", icon: <AlignLeft size={14} strokeWidth={1.5} /> },
                { value: "center", label: "Center" },
                { value: "right", label: "Right" },
              ]}
            />
            <span className="flex items-center gap-1">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </span>
            <span className="inline-flex h-5 items-center gap-1 rounded-sm bg-highlight px-1.5 font-medium text-2xs text-highlight-fg">
              <Bold size={12} strokeWidth={1.5} /> Badge
            </span>
          </div>
        </Block>

        <Block title="Menus, overlays, panels">
          <Overlays />
        </Block>

        <Block title="Status">
          <div className="grid gap-2 sm:grid-cols-3">
            {(["danger", "warning", "success"] as const).map((s) => (
              <div
                key={s}
                className="rounded-sm border px-3 py-2 text-xs"
                style={{
                  background: `var(--${s}-subtle)`,
                  borderColor: `var(--${s}-border)`,
                  color: `var(--${s}-text)`,
                }}
              >
                {s[0]!.toUpperCase() + s.slice(1)} message text
              </div>
            ))}
          </div>
        </Block>
      </main>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 border-border border-b pb-2 font-medium text-fg-muted text-xs">
        {title}
      </h2>
      {children}
    </section>
  );
}
