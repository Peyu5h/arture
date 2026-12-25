import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ModeSwitch } from "@/components/theme-switch";
import { Header } from "@/marketing/header";
import { Star } from "@/marketing/scene";
import { Smooth } from "@/marketing/smooth";
import { display, loop, marker, poster, puja, pujaText } from "./fonts";
import "@/marketing/landing.css";
import "@/marketing/demos.css";
import "@/marketing/agents/agents.css";
import "@/marketing/board.css";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${[display, poster, loop, puja, pujaText, marker].map((f) => f.variable).join(" ")} min-h-dvh bg-bg text-fg`}
    >
      <Smooth>
        <div aria-hidden className="paper-grain" />
        <Header />
        {/* the page slides up off the footer, which waits pinned underneath */}
        <main className="relative z-1 border-border border-b bg-bg">{children}</main>
        <footer className="bottom-0 z-0 overflow-hidden md:sticky">
          <div className="mx-auto grid max-w-360 gap-10 px-6 pt-16 text-sm sm:grid-cols-5 md:px-10">
            <div className="sm:col-span-2">
              <Logo serif className="[&_svg]:h-5" />
              <p className="mt-4 max-w-sm font-display text-fg-muted text-xl leading-snug">
                The creative suite that designs with you. Built in the open.
              </p>
            </div>
            <div className="flex flex-col gap-2 text-fg-muted">
              <p className="font-mono text-2xs text-fg-subtle">Product</p>
              <Link href="/app" className="w-fit hover:text-fg">
                Open the app
              </Link>
              <Link href="/sign-in" className="w-fit hover:text-fg">
                Sign in
              </Link>
            </div>
            <div className="flex flex-col gap-2 text-fg-muted">
              <p className="font-mono text-2xs text-fg-subtle">Explore</p>
              {["Begin", "Suite", "FAQ"].map((n) => (
                <a key={n} href={`/#${n.toLowerCase()}`} className="w-fit hover:text-fg">
                  {n === "FAQ" ? "Questions" : n}
                </a>
              ))}
            </div>
            <div className="flex flex-col items-start gap-3">
              <p className="font-mono text-2xs text-fg-subtle">Appearance</p>
              <ModeSwitch />
            </div>
          </div>
          <p
            aria-hidden
            className="footer-word mx-auto mt-16 max-w-360 select-none px-4 font-display text-fg"
          >
            Arture
            <Star className="size-[0.2em] translate-y-[0.2em] align-top" />
          </p>
        </footer>
      </Smooth>
    </div>
  );
}
