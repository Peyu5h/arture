"use client";

import { cn } from "@arture/ui";
import {
  Clock,
  Folder,
  House,
  LayoutTemplate,
  Palette,
  Settings,
  Star,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { Logo } from "@/components/logo";

const icon = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true };

export function Sidebar({
  count,
  filter,
  onFilter,
  onBrand,
  open,
  onClose,
}: {
  count: number;
  filter: "all" | "starred";
  onFilter: (f: "all" | "starred") => void;
  onBrand: () => void;
  // below md the sidebar is a sheet opened from the header
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={onClose}
          className="fixed inset-0 z-(--z-dialog) bg-overlay md:hidden"
        />
      )}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: keyboard activation of the items inside bubbles as click */}
      <aside
        id="workspace-nav"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a,button")) onClose();
        }}
        className={cn(
          "top-0 h-dvh flex-col border-border border-r bg-bg-subtle md:sticky md:flex",
          open ? "fixed left-0 z-(--z-dialog) flex w-64" : "hidden",
        )}
      >
        <div className="flex h-12 items-center gap-2 px-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-sm px-1 font-semibold text-sm tracking-tight focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Logo className="text-sm" />
          </Link>
        </div>
        <nav aria-label="Workspace" className="mt-2 flex flex-col gap-0.5 px-2">
          <Item
            icon={<House {...icon} />}
            active={filter === "all"}
            onClick={() => onFilter("all")}
          >
            Home
          </Item>
          <Item icon={<Clock {...icon} />} href="#recent">
            Recent
            <span className="ml-auto text-fg-subtle text-xs tabular-nums">{count || ""}</span>
          </Item>
          <Item
            icon={<Star {...icon} />}
            active={filter === "starred"}
            onClick={() => onFilter("starred")}
          >
            Starred
          </Item>
          <Item icon={<LayoutTemplate {...icon} />} href="#templates">
            Templates
          </Item>
          <Item icon={<Palette {...icon} />} onClick={onBrand}>
            Brand kit
          </Item>
          <Item icon={<Trash2 {...icon} />} soon>
            Trash
          </Item>
        </nav>
        <div className="mt-6 px-4">
          <p className="font-medium text-2xs text-fg-subtle uppercase tracking-wider">Folders</p>
          <p className="mt-2 flex items-center gap-2 text-fg-subtle text-xs">
            <Folder size={14} strokeWidth={1.5} absoluteStrokeWidth />
            No folders yet
          </p>
        </div>
        <div className="mt-auto px-2 pb-2">
          <Item icon={<Settings {...icon} />} href="/app/settings">
            Settings
          </Item>
        </div>
        <Storage />
      </aside>
    </>
  );
}

function Item({
  icon,
  children,
  active,
  soon,
  href,
  onClick,
}: {
  icon: ReactNode;
  children: ReactNode;
  active?: boolean;
  soon?: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const cls = cn(
    "flex h-8 w-full items-center gap-2 rounded-sm px-2 text-left text-sm transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-ring [&_svg]:text-fg-muted",
    active
      ? "bg-surface-raised font-medium text-fg shadow-ctl ring-1 ring-a-5 [&_svg]:text-fg"
      : "text-fg-muted hover:bg-surface-hover hover:text-fg",
    soon && "pointer-events-none text-fg-subtle [&_svg]:opacity-60",
  );
  const body = (
    <>
      {icon}
      {children}
      {soon && <span className="ml-auto text-2xs text-fg-subtle">Soon</span>}
    </>
  );
  if (href)
    return (
      <a href={href} className={cls}>
        {body}
      </a>
    );
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={soon}
      aria-current={active ? "page" : undefined}
      className={cls}
    >
      {body}
    </button>
  );
}

function Storage() {
  const [used, setUsed] = useState<{ mb: number; pct: number }>();
  useEffect(() => {
    navigator.storage?.estimate().then((e) =>
      setUsed({
        mb: (e.usage ?? 0) / 1e6,
        pct: Math.min(100, ((e.usage ?? 0) / (e.quota || 1)) * 100),
      }),
    );
  }, []);
  return (
    <div className="border-border border-t p-4">
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-fg-muted">Stored on this device</span>
        <span className="text-fg-subtle tabular-nums">
          {used ? `${used.mb.toFixed(1)} MB` : ""}
        </span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-active">
        <div
          className="h-full rounded-full bg-fg-muted"
          style={{ width: `${Math.max(2, used?.pct ?? 0)}%` }}
        />
      </div>
      <p className="mt-2 text-2xs text-fg-subtle">Sign in to sync across devices.</p>
    </div>
  );
}
