"use client";

import { cn, Kbd } from "@arture/ui";
import { Clock, Folder, House, LayoutTemplate, Palette, Search, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";

const icon = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true };

export function Sidebar({
  count,
  filter,
  onFilter,
  onSearch,
}: {
  count: number;
  filter: "all" | "starred";
  onFilter: (f: "all" | "starred") => void;
  onSearch: () => void;
}) {
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col border-border border-r bg-surface md:flex">
      <div className="flex h-12 items-center gap-2 px-3">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-sm px-1 font-semibold text-sm tracking-tight focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span
            aria-hidden
            className="grid size-6 place-items-center rounded-sm bg-accent font-bold text-accent-fg text-xs"
          >
            A
          </span>
          Arture
        </Link>
      </div>
      <div className="px-3">
        <button
          type="button"
          onClick={onSearch}
          className="flex h-8 w-full items-center gap-2 rounded-sm border border-border bg-bg px-2 text-fg-subtle text-sm transition-colors duration-(--duration-fast) hover:border-border-strong hover:text-fg-muted focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Search size={14} strokeWidth={1.5} absoluteStrokeWidth />
          Search
          <Kbd className="ml-auto">⌘K</Kbd>
        </button>
      </div>
      <nav aria-label="Workspace" className="mt-3 flex flex-col gap-0.5 px-2">
        <Item icon={<House {...icon} />} active={filter === "all"} onClick={() => onFilter("all")}>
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
        <Item icon={<LayoutTemplate {...icon} />} soon>
          Templates
        </Item>
        <Item icon={<Palette {...icon} />} soon>
          Brand kit
        </Item>
        <Item icon={<Trash2 {...icon} />} soon>
          Trash
        </Item>
      </nav>
      <div className="mt-6 px-4">
        <p className="font-medium text-2xs text-fg-subtle">Folders</p>
        <p className="mt-2 flex items-center gap-2 text-fg-subtle text-xs">
          <Folder size={14} strokeWidth={1.5} absoluteStrokeWidth />
          Folders arrive with account sync
        </p>
      </div>
      <Storage />
    </aside>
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
      ? "bg-surface-selected font-medium text-fg"
      : "text-fg-muted hover:bg-surface-hover hover:text-fg",
    soon && "pointer-events-none text-fg-subtle [&_svg]:text-fg-subtle",
  );
  const body = (
    <>
      {icon}
      {children}
      {soon && <span className="ml-auto text-2xs">Soon</span>}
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
    <div className="mt-auto border-border border-t p-4">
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
