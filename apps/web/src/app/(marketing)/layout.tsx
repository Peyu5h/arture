import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ModeSwitch, PaletteSwitch } from "@/components/theme-switch";
import { display } from "./fonts";
import "@/marketing/landing.css";

const SECTIONS = [
  ["#product", "Product"],
  ["#modules", "Suite"],
  ["#agent", "Agent"],
  ["#details", "Details"],
  ["#faq", "Questions"],
] as const;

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
          <nav aria-label="Sections" className="hidden items-center gap-1 lg:flex">
            {SECTIONS.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="inline-flex h-8 items-center rounded-sm px-2.5 text-fg-muted text-sm transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
              >
                {label}
              </a>
            ))}
          </nav>
          <nav aria-label="Main" className="ml-auto flex items-center gap-2">
            <Link
              href="/sign-in"
              className="inline-flex h-8 items-center rounded-sm px-3 font-medium text-fg-muted text-sm transition-colors duration-(--duration-fast) hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
            >
              Sign in
            </Link>
            <Link
              href="/app"
              className="inline-flex h-8 items-center rounded-sm bg-accent px-3 font-medium text-accent-fg text-sm shadow-ctl-accent transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
            >
              Start for free
            </Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="overflow-hidden border-border border-t">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 pt-14 text-sm sm:grid-cols-3">
          <div>
            <Logo />
            <p className="mt-3 max-w-60 text-fg-muted">
              A creative suite with an agent that shows its work. Built in the open.
            </p>
          </div>
          <div className="flex flex-col gap-2 text-fg-muted">
            <p className="font-medium text-fg text-xs">Product</p>
            <Link href="/app" className="w-fit hover:text-fg">
              Open the app
            </Link>
            <Link href="/sign-in" className="w-fit hover:text-fg">
              Sign in
            </Link>
            <a href="#faq" className="w-fit hover:text-fg">
              Questions
            </a>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <PaletteSwitch themes={["graphite", "paper", "ink"]} />
            <ModeSwitch />
          </div>
        </div>
        <p
          aria-hidden
          className="footer-word mx-auto max-w-6xl select-none px-6 font-display text-fg"
        >
          Arture
        </p>
      </footer>
    </div>
  );
}
