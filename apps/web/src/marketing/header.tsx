"use client";

import { cn } from "@arture/ui";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";

const NAV = ["Design", "Prompt", "Agents", "Craft", "Suite", "Begin"];

export function Header() {
  const [active, setActive] = useState<string>();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 16);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const id of [...NAV.map((n) => n.toLowerCase()), "hero", "faq"]) {
      const el = document.getElementById(id);
      if (el) seen.observe(el);
    }
    return () => seen.disconnect();
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-(--z-panel) border-b transition-colors duration-300",
        scrolled ? "border-border bg-bg" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-360 items-center gap-8 px-6 md:px-10">
        <Link
          href="/"
          aria-label="Arture home"
          className="rounded-sm text-lg focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Logo serif className="[&_svg]:h-5" />
        </Link>
        <nav aria-label="Scenes" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => {
            const on = active === n.toLowerCase();
            return (
              <a
                key={n}
                href={`#${n.toLowerCase()}`}
                aria-current={on ? "true" : undefined}
                className={cn(
                  "relative inline-flex h-8 items-center gap-1.5 rounded-sm px-3 text-sm transition-colors duration-(--duration-fast) focus-visible:outline-2 focus-visible:outline-ring",
                  on ? "text-fg" : "text-fg-muted hover:text-fg",
                )}
              >
                {n}
                {on && (
                  <motion.span
                    layoutId="scene-line"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    className="absolute inset-x-3 -bottom-px h-px bg-fg"
                  />
                )}
              </a>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/sign-in"
            className="inline-flex h-9 items-center rounded-md px-3 text-fg-muted text-sm transition-colors duration-(--duration-fast) hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
          >
            Sign in
          </Link>
          <Link
            href="/app"
            className="inline-flex h-9 items-center rounded-md bg-accent px-4 font-medium text-accent-fg text-sm shadow-ctl-accent transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
          >
            Start designing
          </Link>
        </div>
      </div>
    </header>
  );
}
