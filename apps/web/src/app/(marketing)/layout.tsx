import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ModeSwitch, PaletteSwitch } from "@/components/theme-switch";
import { display } from "./fonts";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${display.variable} min-h-dvh bg-bg text-fg`}>
      <header className="sticky top-0 z-(--z-panel) border-border border-b bg-bg/90 backdrop-blur-none">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-6">
          <Link
            href="/"
            aria-label="Arture home"
            className="rounded-sm text-base focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Logo className="[&_svg]:h-5" />
          </Link>
          <nav aria-label="Main" className="ml-auto flex items-center gap-2">
            <Link
              href="/sign-in"
              className="inline-flex h-8 items-center rounded-sm px-3 font-medium text-fg-muted text-sm transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
            >
              Sign in
            </Link>
            <Link
              href="/app"
              className="inline-flex h-8 items-center rounded-sm bg-accent px-3 font-medium text-accent-fg text-sm transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
            >
              Start for free
            </Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-border border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-6 py-8 text-fg-subtle text-xs">
          <span>Arture, built in the open</span>
          <div className="ml-auto flex flex-wrap items-center gap-3">
            <PaletteSwitch themes={["graphite", "paper", "ink"]} />
            <ModeSwitch />
          </div>
        </div>
      </footer>
    </div>
  );
}
