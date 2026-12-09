"use client";

import { SegmentedControl } from "@arture/ui";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { setTheme as setPalette, type Theme } from "@/lib/theme";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
const MODES = [
  { value: "light", label: "Light", icon: <Sun {...icon} /> },
  { value: "dark", label: "Dark", icon: <Moon {...icon} /> },
  { value: "system", label: "System", icon: <Monitor {...icon} /> },
] as const;

type Mode = (typeof MODES)[number]["value"];

export function ModeSwitch() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  return (
    <SegmentedControl
      label="Colour mode"
      items={MODES}
      value={mounted ? (theme as Mode) : undefined}
      onChange={setTheme}
    />
  );
}

export function PaletteSwitch({ themes }: { themes: readonly Theme[] }) {
  const [current, setCurrent] = useState<Theme>();
  useEffect(() => setCurrent((document.documentElement.dataset.theme as Theme) ?? "graphite"), []);
  return (
    <SegmentedControl
      label="Theme"
      items={themes.map((t) => ({ value: t, label: t[0]!.toUpperCase() + t.slice(1) }))}
      value={current}
      onChange={(t) => {
        setPalette(t);
        setCurrent(t);
      }}
    />
  );
}

function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}
