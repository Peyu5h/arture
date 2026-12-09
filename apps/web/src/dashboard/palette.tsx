"use client";

import {
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPalette,
} from "@arture/ui";
import { FileImage, Monitor, Moon, Plus, Sun, Palette as Swatch } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import type { LocalDoc } from "@/lib/local-docs";
import { FORMATS, type Format } from "@/lib/presets";
import { setTheme, THEMES } from "@/lib/theme";

export function Palette({
  open,
  onOpenChange,
  docs,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  docs: LocalDoc[];
  onCreate: (f: Format) => void;
}) {
  const router = useRouter();
  const { setTheme: setMode } = useTheme();
  const run = (fn: () => void) => () => {
    onOpenChange(false);
    fn();
  };
  return (
    <CommandPalette open={open} onOpenChange={onOpenChange} label="Search designs and commands">
      <CommandInput placeholder="Search designs and commands" />
      <CommandList>
        <CommandEmpty>No matches</CommandEmpty>
        {docs.length > 0 && (
          <CommandGroup heading="Designs">
            {docs.slice(0, 8).map((d) => (
              <CommandItem
                key={d.id}
                value={`open ${d.title} ${d.id}`}
                onSelect={run(() => router.push(`/app/d/${d.id}`))}
              >
                <FileImage /> {d.title}
                <span className="ml-auto text-fg-subtle text-xs tabular-nums">
                  {d.w}×{d.h}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        <CommandGroup heading="Create">
          {FORMATS.filter((f) => f.ready).map((f) => (
            <CommandItem key={f.id} value={`new ${f.label}`} onSelect={run(() => onCreate(f))}>
              <Plus /> New {f.label.toLowerCase()}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Appearance">
          {THEMES.map((t) => (
            <CommandItem key={t} value={`theme ${t}`} onSelect={run(() => setTheme(t))}>
              <Swatch /> Theme: {t[0]!.toUpperCase() + t.slice(1)}
            </CommandItem>
          ))}
          <CommandItem value="mode light" onSelect={run(() => setMode("light"))}>
            <Sun /> Light mode
          </CommandItem>
          <CommandItem value="mode dark" onSelect={run(() => setMode("dark"))}>
            <Moon /> Dark mode
          </CommandItem>
          <CommandItem value="mode system" onSelect={run(() => setMode("system"))}>
            <Monitor /> Match system
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandPalette>
  );
}
