"use client";

import { Menu, MenuContent, MenuItem, MenuLabel, MenuTrigger } from "@arture/ui";
import type { ReactNode } from "react";
import { FORMATS, type Format } from "@/lib/presets";

const READY = FORMATS.filter((f) => f.ready);

export function NewMenu({
  children,
  onCreate,
  align = "end",
}: {
  children: ReactNode;
  onCreate: (f: Format) => void;
  align?: "start" | "end";
}) {
  return (
    <Menu>
      <MenuTrigger asChild>{children}</MenuTrigger>
      <MenuContent align={align} className="w-56">
        <MenuLabel>New design</MenuLabel>
        {READY.map((f) => (
          <MenuItem key={f.id} onSelect={() => onCreate(f)}>
            {f.label}
            <span className="ml-auto text-fg-subtle text-xs tabular-nums">
              {f.w ? `${f.w}×${f.h}` : f.id === "custom" && "Any"}
            </span>
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}
