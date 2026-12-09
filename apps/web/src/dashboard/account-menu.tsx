"use client";

import {
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@arture/ui";
import { LogIn, LogOut, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { setTheme as setPalette, THEMES, type Theme } from "@/lib/theme";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
// swatch only: each theme's page tone and signature mark
const SWATCH: Record<Theme, [string, string]> = {
  graphite: ["#fcfcfd", "#18181b"],
  paper: ["#f7f4ec", "#3f3a2e"],
  ink: ["#ffffff", "#000000"],
  slate: ["#f6f8fb", "#334155"],
  cobalt: ["#f7f9fd", "#2f5fe0"],
  citron: ["#fbfbf2", "#c5e83c"],
};

export function AccountMenu() {
  const router = useRouter();
  const { data, isPending } = authClient.useSession();
  const { theme: mode, setTheme: setMode } = useTheme();
  const [palette, setP] = useState<Theme>();
  useEffect(() => setP((document.documentElement.dataset.theme as Theme) ?? "graphite"), []);

  if (isPending)
    return <div aria-busy className="size-7 animate-pulse rounded-full bg-surface-hover" />;
  const user = data?.user;
  const name = !user ? "Not signed in" : user.isAnonymous ? "Guest" : user.name || user.email;

  return (
    <Menu onOpenChange={(o) => o && setP(document.documentElement.dataset.theme as Theme)}>
      <MenuTrigger
        aria-label="Account and appearance"
        className="grid size-7 place-items-center rounded-full bg-surface-active font-medium text-fg-muted text-xs outline-none transition-colors duration-(--duration-fast) hover:bg-surface-selected hover:text-fg focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-1 data-[state=open]:bg-surface-selected"
      >
        {user ? name[0]!.toUpperCase() : <UserRound {...icon} />}
      </MenuTrigger>
      <MenuContent align="end" className="w-60">
        <div className="px-2 py-1.5">
          <p className="truncate font-medium text-sm">{name}</p>
          <p className="truncate text-fg-subtle text-xs">
            {!user
              ? "Designs stay on this device"
              : user.isAnonymous
                ? "Guest session"
                : user.email}
          </p>
        </div>
        <MenuSeparator />
        <MenuLabel>Theme</MenuLabel>
        <MenuRadioGroup
          value={palette}
          onValueChange={(v) => {
            setPalette(v as Theme);
            setP(v as Theme);
          }}
        >
          {THEMES.map((t) => (
            <MenuRadioItem key={t} value={t} onSelect={(e) => e.preventDefault()}>
              <span
                aria-hidden
                className="grid size-3.5 place-items-center rounded-full border border-border-strong"
                style={{ background: SWATCH[t][0] }}
              >
                <span className="size-1.5 rounded-full" style={{ background: SWATCH[t][1] }} />
              </span>
              {t[0]!.toUpperCase() + t.slice(1)}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuLabel>Mode</MenuLabel>
        <MenuRadioGroup value={mode} onValueChange={setMode}>
          {["light", "dark", "system"].map((m) => (
            <MenuRadioItem key={m} value={m} onSelect={(e) => e.preventDefault()}>
              {m[0]!.toUpperCase() + m.slice(1)}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
        <MenuSeparator />
        {user ? (
          <MenuItem
            onSelect={async () => {
              await authClient.signOut();
              router.refresh();
            }}
          >
            <LogOut {...icon} /> Sign out
          </MenuItem>
        ) : (
          <MenuItem onSelect={() => router.push("/sign-in")}>
            <LogIn {...icon} /> Sign in to sync
          </MenuItem>
        )}
      </MenuContent>
    </Menu>
  );
}
