"use client";

import { cn } from "@arture/ui";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";

const NAV = ["Design", "Agents", "Craft", "Suite", "Begin"];

export function Header() {
  const [active, setActive] = useState<string>();
  const [scrolled, setScrolled] = useState(false);
  // past the hero the bar widens and offers the cta; the hero has its own until then
  const [past, setPast] = useState(false);
  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 16);
      setPast(window.scrollY > window.innerHeight * 0.85);
    };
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
        "fixed inset-x-0 top-0 z-(--z-panel) border-b transition-[background-color,border-color] duration-300",
        scrolled
          ? "border-border bg-bg/80 backdrop-blur-md supports-[backdrop-filter]:bg-bg/70"
          : "border-transparent",
      )}
    >
      <div
        className={cn(
          "mx-auto flex items-center gap-2 px-6 transition-[max-width,height] duration-500 ease-(--ease-out) md:gap-8 md:px-10",
          past ? "h-16 max-w-360" : "h-14 max-w-6xl",
        )}
      >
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
            className="inline-flex h-9 items-center whitespace-nowrap rounded-md px-3 text-fg-muted text-sm transition-colors duration-(--duration-fast) hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
          >
            Sign in
          </Link>
          <AnimatePresence initial={false}>
            {past && (
              <motion.span
                className="inline-flex overflow-hidden"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              >
                <Link
                  href="/app"
                  className="ml-1 inline-flex h-9 items-center whitespace-nowrap rounded-md bg-accent px-4 font-medium text-accent-fg text-sm shadow-ctl-accent transition-colors duration-(--duration-fast) hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-ring focus-visible:-outline-offset-2 active:bg-accent-hover"
                >
                  Start designing
                </Link>
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
