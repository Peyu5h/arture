import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { ModeSwitch } from "@/components/theme-switch";
import { Header } from "@/marketing/header";
import { Smooth } from "@/marketing/smooth";
import { display } from "./fonts";
import "@/marketing/landing.css";
import "@/marketing/demos.css";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${display.variable} min-h-dvh bg-bg text-fg`}>
      <Smooth />
      <div aria-hidden className="paper-grain" />
      <Header />
      <main>{children}</main>
      <footer className="overflow-hidden border-border border-t">
        <div className="mx-auto grid max-w-360 gap-10 px-6 pt-16 text-sm sm:grid-cols-5 md:px-10">
          <div className="sm:col-span-2">
            <Logo className="text-base" />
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
            {["Templates", "Suite", "FAQ"].map((n) => (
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
          Arture<span className="text-brand">.</span>
        </p>
      </footer>
    </div>
  );
}
